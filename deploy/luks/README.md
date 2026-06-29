# LUKS2 encryption at rest — OLS data volume (AgDR-0234 / #481)

Implements [AgDR-0234](../../docs/agdr/AgDR-0234-encryption-at-rest-luks-volume-encryption.md)
Path C: a host-side **LUKS2 container**, unlocked **post-boot** by a systemd unit that
fetches the key from the already-live **OKMS** (no manual passphrase, no offline keyfile).
Full plan + cutover + DR: [`docs/runbooks/encryption-at-rest-luks.md`](../../docs/runbooks/encryption-at-rest-luks.md).

## Files

| File                                                | Role                                                                                                                                                                                                                                                                                                |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ols-data-unlock.sh`                                | Boot hook — fetch the LUKS key from OKMS (Vault KV2 over mTLS, the same channel as the backend), `cryptsetup open` the LUKS2 container, mount it at Docker's **volumes** dir `/var/lib/docker/volumes` (the data; rebuildable `overlay2` images stay plaintext — AgDR-0234 scope). **Fail-closed.** |
| `ols-data-crypt.service`                            | systemd oneshot running the hook, `After=network-online.target`, `Before=docker.service`.                                                                                                                                                                                                           |
| `docker.service.d/10-ols-data-crypt.conf`           | Docker drop-in: `Requires=` + `After=` the unlock unit → docker won't start if the volume is locked (fail-closed).                                                                                                                                                                                  |
| `../../scripts/fitness/check-encryption-at-rest.sh` | Host audit — assert the data mount is `crypt` (AgDR-0234/0132).                                                                                                                                                                                                                                     |

## Deploy (cutover, PO-gated — see the runbook §6)

```sh
# on prod, as root:
install -D -m700 deploy/luks/ols-data-unlock.sh                 /opt/ols/luks/ols-data-unlock.sh
install -D -m644 deploy/luks/ols-data-crypt.service            /etc/systemd/system/ols-data-crypt.service
install -D -m644 deploy/luks/docker.service.d/10-ols-data-crypt.conf \
                                                               /etc/systemd/system/docker.service.d/10-ols-data-crypt.conf
systemctl daemon-reload && systemctl enable ols-data-crypt.service
```

## Key model

OKMS-only, no offline keyfile. The LUKS key lives at `secret/data/ols-luks`
(`luks_data_key`); the runtime cert is **read-only least-privilege**
(`okms:apikms:secret/get` + `okms:apikms:secret/version/getData`). The full
OKMS→`cryptsetup` unlock path + fail-closed-on-wrong-key were validated end-to-end on a
disposable loopback against the **live** OKMS on 2026-06-18 (cipher confirmed
`aes-xts-plain64`, 512-bit key = AES-256-XTS, per AgDR-0234).

## Status — EXECUTED on prod 2026-06-18

Cutover done: `/var/lib/docker/volumes` (postgres, forgejo, seaweedfs, observability —
837k files, ~69 GB) migrated onto the LUKS2 volume; `overlay2` images left plaintext
(rebuildable, keeps the copy within single-disk headroom). **Unattended OKMS auto-unlock
proven across a real reboot** — `journalctl -u ols-data-crypt.service` shows
`luks-unlock: /var/lib/docker/volumes unlocked + mounted via dm-crypt (ols_data)` with no
human, docker fail-closed behind it, `OLS_ENCRYPTION_AUDIT=1` fitness **PASS**. Data
integrity verified (logical sizes source==encrypted; the seaweedfs `du` drop was `rsync -S`
sparse, not loss). Gotcha for re-runs: prod had **no `rsync`** pre-installed; install it
first.
