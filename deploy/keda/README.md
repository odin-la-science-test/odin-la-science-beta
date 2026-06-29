# KEDA Forgejo runner autoscaler (paved-road mandate, AgDR-0107)

This directory ships the manifests for the **canonical Forgejo runner
autoscaler** : KEDA on single-node k3s, with the official Forgejo scaler.

## Prerequisites

1. **Forgejo server** ≥ v11 — first release exposing the
   `/api/v1/{scope}/actions/runners/jobs` queue-depth endpoints the KEDA
   scaler polls. AgDR-0012 mandates the latest stable, which is well past
   v11 today. Older Forgejo servers (≤ 10) return HTTP 404 on these paths,
   the KEDA scaler logs a permanent error, and no Jobs are ever spawned.
2. **forgejo-runner image** = the same major as the Forgejo server
   (`code.forgejo.org/forgejo/runner:<N>` where `<N>` matches the
   `forgejo:<N>` server tag). The runner protocol breaks across server
   majors — the `forgejo-scaled-job.yml` template ships `runner:12` to
   peer Forgejo `:15+` ; bump the image tag whenever the server crosses
   a major boundary. The `one-job` subcommand has been stable since
   runner v6.
3. **k3s** single-node installed on the same host as the Compose stack (or
   on a separate VPS). k3s is the CNCF-graduated lightweight Kubernetes
   distribution ; single-binary install :

   ```bash
   curl -sfL https://get.k3s.io | sh -
   sudo k3s kubectl get nodes  # verify
   ```

   Note : `spr init` does NOT install k3s today — separate ops step.
   Track this in `ALIGNMENT.local.md` as `[align-paved]` finding until
   the install is automated via the Ansible role (AgDR-0102).

4. **kubectl** + **helm** on the host (for KEDA install).

## Install KEDA

```bash
helm repo add kedacore https://kedacore.github.io/charts
helm repo update
helm install keda kedacore/keda --namespace keda --create-namespace
kubectl get pods -n keda  # verify : keda-operator + keda-metrics-apiserver Running
```

## Configure the Forgejo scaler

1. **Create a Forgejo API token for the KEDA scaler** with scopes matching the
   ScaledJob trigger scope. For the default org-scope (`org: "Odin-La-Science"`
   in `forgejo-scaled-job.yml`), the token needs `read:organization` +
   `read:runner` (the queue endpoint
   `/api/v1/orgs/{org}/actions/runners/jobs` accepts these). For
   `global: "true"` scope (admin), use `read:admin` instead. Mint via
   Forgejo UI → Settings → Applications → Generate New Token. Rotate via
   the OVH Secret Manager integration (AgDR-0105) when feasible.

2. **Mint a runner registration token** (separate from the API token) from
   Forgejo → org Settings → Actions → Runners → "Create new runner" — copy
   the displayed registration token. This token is consumed by
   `forgejo-runner register` inside each spawned pod.

3. **Create the runners namespace, then store both tokens + Forgejo URL** in a
   k8s Secret **in that namespace**. The `forgejo-scaled-job.yml` resources are
   pinned to `forgejo-runners`, and both consumers of this Secret resolve it
   **within their own namespace** — the runner pod via `secretKeyRef` (standard
   k8s: a pod reads Secrets from its own namespace) and the namespaced
   `TriggerAuthentication` via `secretTargetRef` (KEDA: "Each `TriggerAuthentication`
   is defined in one namespace and can only be used by a `ScaledObject` in that
   same namespace", <https://keda.sh/docs/latest/concepts/authentication/>). So the
   Secret MUST live in `forgejo-runners`, not the context default :

   ```bash
   kubectl create namespace forgejo-runners
   kubectl create secret generic forgejo-keda -n forgejo-runners \
     --from-literal=forgejoToken='<API_TOKEN_FOR_KEDA>' \
     --from-literal=forgejoRunnerToken='<REGISTRATION_TOKEN_FOR_RUNNER>' \
     --from-literal=forgejoApiURL='https://forgejo.odinlascience.fr'
   ```

   The `forgejoApiURL` key is consumed by the runner pod's `register` command
   (env-injected) ; the `address:` field in `forgejo-scaled-job.yml` is
   substituted by `spr init` for the KEDA scaler itself.

4. **Apply the ScaledJob.** Every resource sets `metadata.namespace` to
   `forgejo-runners`, so a bare apply is deterministic — no `-n` needed, and a
   mismatched `-n` is rejected rather than silently retargeted :

   ```bash
   kubectl apply -f forgejo-scaled-job.yml
   ```

5. **Verify** : push a commit that triggers a CI job. Within ~10s KEDA
   should spawn a `Job` resource with a `forgejo-runner one-job` pod that
   registers, runs, exits. `kubectl get jobs` shows the burst.

## Tuning

- `minReplicaCount: 0` (default) → scale-to-zero when idle. No runners
  consume RAM when there's no queue.
- `maxReplicaCount: 10` (default) → cap concurrent runners. Tune up
  based on host capacity (8 cores → 6 ; 16 cores → 12).
- `pollingInterval: 10` seconds → frequency of Forgejo queue polling.
  Lower = faster reaction, higher API load. 10s is the KEDA default and
  fits typical CI workloads.
- `cooldownPeriod: 30` seconds → idle time before scaling down. Avoids
  thrashing on short job bursts.

## Forgejo-side configuration

The runner image (`code.forgejo.org/forgejo/runner:6`) and labels
(`self-hosted, linux, docker, ovh-eu` per AgDR-0107) are identical to
the Compose stop-gap. Workflows do NOT need to change ; they continue
to `runs-on: self-hosted`.

The Docker socket mount (per the [Forgejo docker-access docs](https://forgejo.org/docs/latest/admin/actions/docker-access/))
is configured at the pod level (volumeMounts in the `forgejo-scaled-job.yml`
template — uses the host's `/var/run/docker.sock` via hostPath).

## Cross-references

- AgDR-0107 §Autoscaler — mandates KEDA on k3s as the paved-road choice.
- AgDR-0099 — Docker isolation (per-job ephemeral containers).
- AgDR-0102 — Ansible role for provisioning (k3s install automation
  pending).
- AgDR-0153 — Backup + DR (k3s state is reconstructible from declarative
  manifests in git, no backup needed for the cluster itself ; only the
  Forgejo data + database remain in the AgDR-0089/0087/0088 scope).
