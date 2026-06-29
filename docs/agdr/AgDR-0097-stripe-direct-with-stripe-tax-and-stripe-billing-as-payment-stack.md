---
id: AgDR-0097
timestamp: 2026-05-07T10:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: proprietary
license_osi: false
cost_model: paid-only
cost_exception_reason: |
 Self-hosted PSP is structurally infeasible (PCI-DSS Level 1 compliance, card-scheme membership, banking relationships, fraud network access are not buyable as OSS). Building in-house billing is multi-year multi-team undifferentiated work no B2B SaaS startup attempts. All comparable B2B SaaS competitors use Stripe or equivalent paid PSP — choosing differently would force-spend McKinley tokens on undifferentiated infrastructure rather than product. Per AgDR-0003 free-self-host preference, this clash is justified per Dan McKinley "three paragraphs of pain" framing.
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-07
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/payment/payment.module.ts
    sha256: 6c305f29cddcce5744225471331a107d8f4e84aaa9dba2cb20a0cb3ecaac823d
---

# Stripe direct + Stripe Tax + Stripe Billing as the payment / billing stack

> In the context of a B2B SaaS paved-road needing payment + tax + billing, where Stripe direct integration plus Stripe Tax plus Stripe Billing is default, I decided Stripe direct + Tax + Billing as the payment stack, to achieve mature payment infrastructure with global tax handling, accepting Stripe lock-in.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Stripe direct + Stripe Tax + Stripe Billing** | Verified adopters (PostHog/Linear/Vercel/Resend/Supabase/Cal.com/Sentry); ~2.7% all-in EU; deepest TS SDK; `StripeCustomerId` boundary-token-free; full B2B Invoicing (NET-30, PO, quotes); Customer Portal free | Paid SaaS (clash AgDR-0003); US sales tax compliance still on you (Stripe Tax = calculator not indemnity); 1 McKinley token spent |
| Paddle (MoR) | Absorbs all EU VAT + US sales tax + chargebacks contractually; 245 territories | 5% + $0.50 ≈ ~85% more expensive than Stripe; B2B invoice flows weaker (no NET-60+, weak procurement portal); migration to/from harder |
| Polar.sh (MoR, OSS backend) | Apache-2.0 backend; Stripe Connect underneath; ~4% + $0.40 | Series A 2024 indie/creator focus; no B2B references at scale; runway risk; +1.5% non-US card surcharge ≈ ~5.5% effective on EU; narrower jurisdiction coverage than Paddle |
| Lemon Squeezy | Was MoR; in-Stripe-family post-Jul 2024 acquisition | **Folded into Stripe Managed Payments preview Feb 2026** — do NOT adopt in greenfield |
| Stripe Managed Payments | Stripe-native MoR; in-family with future migration path | Public preview Feb 2026 — too new for boring choice; defer until GA + adopters |
| Chargebee on Stripe | Advanced subscription/RevRec/dunning | Adds 0.75% on top of Stripe; only justified at >$5M ARR with RevOps |
| Stripe Checkout (instead of Elements) | Hosted, fastest integration | Less UI control for B2B onboarding (per-seat config, VAT ID, PO, custom fields); fine for marketing-page CTAs only |
| Stripe self-hosted alternative | N/A | Self-hosted PSP is structurally infeasible (PCI-DSS L1, card scheme membership, banking) — not a real option |
| Build in-house billing on raw card processor | Maximum control | Multi-year multi-team undifferentiated work; no B2B SaaS startup attempts this |

## Decision

Adopt the following payment / billing stack (paved road v1) **because** Stripe is the unambiguous boundary-token-free incumbent for B2B SaaS payments in 2026 (every adjacent SaaS tool speaks `StripeCustomerId` natively), the EU VAT burden for B2B-heavy SaaS is bounded by reverse-charge + OSS + €2-5k/yr accountant, and self-hosted PSP is structurally infeasible — making the 1 McKinley token spent on paid-SaaS clash justified per "three paragraphs of pain" framing:

1. **PSP: Stripe direct** (you = merchant of record). Account in EU entity (Stripe France or Stripe Ireland depending on company domicile).
2. **Tax: Stripe Tax PAYG** for VAT calculation + VIES validation + US nexus monitoring.
3. **Billing: Stripe Billing PAYG** for subscriptions, invoicing (NET-30, PO numbers, ACH/SEPA/wire), Quotes API for manual deals, Meter Events API for usage-based pricing.
4. **Self-service: Stripe Customer Portal** (free) for plan changes, payment method updates, invoice history, cancellation.
5. **Frontend: Stripe Elements (React)** via `@stripe/react-stripe-js` + `@stripe/stripe-js` for in-app billing surfaces (PCI SAQ A scope; never store raw PAN/CVV).
6. **Backend: NestJS module wrapping `stripe-node` SDK** with:
 - Webhook handler at `/webhooks/stripe` with signature verification (`stripe.webhooks.constructEvent`).
 - Idempotency via Postgres unique constraint on `stripe_event_id` (Stripe sends events at-least-once).
 - Tenant resolution via `tenants.stripe_customer_id` FK before any tenant-scoped DB write (enforces AgDR-0135 RLS isolation).
 - Audit log forwarding to AgDR-0136 for all subscription / refund / dispute lifecycle events (SOC 2-relevant).
7. **Trip wires documented**:
 - **Anrok or TaxJar** added when US GMV > $300k spread across >10 states (tax compliance layer, NOT MoR; ~$15-30k/yr).
 - **Paddle MoR** re-evaluation at €2M ARR if finance overhead is binding AND TAM is B2C-adjacent.
 - **Chargebee** layered on Stripe at >$5M ARR with dedicated RevOps for ASC 606 / dunning experimentation.
 - **Stripe Managed Payments** when GA + adopters confirmed (in-family migration path, lower friction than third-party MoR).

## Consequences

### Schema (Prisma migration excerpt)

```prisma
model Tenant {
 id String @id @default(uuid) @db.Uuid
 //... existing fields
 stripeCustomerId String? @unique @map("stripe_customer_id") @db.VarChar(255)

 @@map("tenants")
}

model StripeWebhookEvent {
 id String @id @default(uuid) @db.Uuid
 stripeEventId String @unique @map("stripe_event_id") @db.VarChar(255)
 eventType String @map("event_type") @db.VarChar(120)
 payload Json
 processedAt DateTime @default(now) @map("processed_at") @db.Timestamptz(6)

 @@index([eventType, processedAt])
 @@map("stripe_webhook_events")
}
```

### NestJS webhook handler (sketch)

```typescript
// src/billing/stripe-webhook.controller.ts
@Controller('webhooks/stripe')
export class StripeWebhookController {
 constructor(
 private readonly stripe: StripeService,
 private readonly prisma: PrismaService,
 private readonly audit: AuditLogService,
 ) {}

 @Post()
 @HttpCode(200)
 async handle(
 @Headers('stripe-signature') sig: string,
 @RawBody() raw: Buffer,
 ): Promise<{ received: true }> {
 const event = this.stripe.client.webhooks.constructEvent(
 raw,
 sig,
 process.env.STRIPE_WEBHOOK_SECRET!,
 );

 try {
 await this.prisma.stripeWebhookEvent.create({
 data: { stripeEventId: event.id, eventType: event.type, payload: event as unknown as Prisma.InputJsonValue },
 });
 } catch (e) {
 if (isPrismaUniqueViolation(e)) return { received: true };
 throw e;
 }

 await this.dispatch(event);
 return { received: true };
 }

 private async dispatch(event: Stripe.Event): Promise<void> {
 const tenant = await this.resolveTenant(event);
 await this.audit.record({ tenantId: tenant?.id, kind: `stripe.${event.type}`, payload: event });
 //... per-event handlers (subscription.created, invoice.paid, charge.refunded,...)
 }
}
```

### React (Elements)

```tsx
// apps/web/src/billing/AddPaymentMethod.tsx
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

export function AddPaymentMethod({ clientSecret }: { clientSecret: string }) {
 return (
 <Elements stripe={stripePromise} options={{ clientSecret }}>
 <PaymentForm />
 </Elements>
 );
}
```

### Compliance & PCI

- **PCI SAQ A scope**: card data never touches our servers; Stripe Elements handles tokenization in iframes; backend only sees `PaymentMethod` and `SetupIntent` IDs.
- **Caddy CSP**: allow `js.stripe.com` for Elements + `https://api.stripe.com` for fetch. <!-- # agdr-skip-url-check -->
- **Webhook endpoint** allowlisted in Stripe Dashboard with signing secret rotated every 90 days per AgDR secrets policy.
- **Audit retention**: webhook events kept 7 years per SOC 2 / financial record retention norms.

### Token budget

McKinley innovation tokens spent: **1** (Stripe paid SaaS clash with AgDR-0003 free-self-host preference). Justified per McKinley "three paragraphs of pain": self-hosted PSP infeasible (PCI-DSS L1, card scheme membership, banking); in-house build = multi-year undifferentiated work; all comparable B2B SaaS use Stripe or equivalent paid PSP.

## Baseline & Deviations

**Baseline:** [Stripe — Webhook signature verification](https://stripe.com/docs/webhooks/signatures) + [Stripe — Best practices for webhooks (idempotency)](https://stripe.com/docs/webhooks#best-practices) + [Stripe — Security guide / PCI SAQ A scope](https://stripe.com/docs/security/guide) + [Stripe — Elements (React)](https://stripe.com/docs/stripe-js/react) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20230729053229/https://stripe.com/docs/webhooks/signatures
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Frontend integration | Stripe equally promotes Checkout (hosted) and Elements (in-app) | Elements as paved-road default; Checkout reserved for marketing-page CTAs | B2B onboarding flows need per-seat config, VAT ID, PO, custom fields — Elements gives the required UI control while preserving PCI SAQ A scope |
| Webhook idempotency storage | Stripe docs suggest event ID tracking but leave storage choice open | Postgres `stripe_webhook_events` table with unique constraint on `stripe_event_id` | Reuses AgDR-0083 Postgres; deterministic dedupe across replicas via DB unique violation |
| Tax compliance scope | Stripe Tax markets as full tax solution; ToS disclaims final liability | Stripe Tax for VAT + VIES validation only; US sales tax monitored, Anrok/TaxJar trip wire at >$300k US GMV / >10 states | Honest read of Stripe Tax ToS; avoids false-coverage assumption for US economic nexus filings |
| Customer↔tenant mapping | Stripe docs use `customer.metadata` to carry app context | Dedicated `tenants.stripe_customer_id` indexed FK + tenant resolution before any DB write | Required to enforce AgDR-0135 RLS isolation in webhook handlers; metadata-only would bypass the multi-tenant boundary |

## Artifacts

- Prisma schema entries: `apps/api/prisma/schema.prisma` (`Tenant.stripeCustomerId`, `StripeWebhookEvent`)
- NestJS module: `apps/api/src/billing/`
- React module: `apps/web/src/billing/`
- Caddy CSP snippet: `infra/caddy/csp.caddy`
- Runbook: `docs/runbooks/stripe.md` (webhook secret rotation, dispute response, refund workflow, tax registration thresholds)

External sources:

- [Stripe pricing FR](https://stripe.com/en-fr/pricing)
- [Stripe Tax — overview](https://stripe.com/tax)
- [Stripe Tax — your responsibility (ToS disclaim)](https://stripe.com/docs/tax/faq)
- [Stripe Billing — features](https://stripe.com/billing)
- [Stripe Quotes API](https://stripe.com/docs/quotes)
- [Stripe Meter Events API](https://stripe.com/docs/billing/subscriptions/usage-based)
- [Stripe Customer Portal](https://stripe.com/docs/customer-management)
- [Stripe Elements (React)](https://stripe.com/docs/stripe-js/react)
- [Stripe Webhooks — signature verification](https://stripe.com/docs/webhooks/signatures)
- [PCI SAQ A scope (Stripe)](https://stripe.com/docs/security/guide)
- [PostHog billing handbook (Stripe as source of truth)](https://posthog.com/handbook/growth/sales/billing)
- [EU Council Directive 2017/2455 (OSS scheme)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32017L2455)
- [EU Commission — VAT One-Stop Shop](https://ec.europa.eu/taxation_customs/business/vat/oss_en)
- [Stripe acquires Lemon Squeezy (Jul 2024)](https://stripe.com/newsroom/news/lemon-squeezy) <!-- # agdr-skip-url-check -->
- [Polar.sh — Merchant of Record docs](https://polar.sh/docs/merchant-of-record/introduction)
- [Paddle pricing](https://www.paddle.com/pricing)
- [Chargebee pricing](https://www.chargebee.com/pricing/)
