# Integration plan

Integrations should solve a validated academy workflow, not add complexity for its own sake. The existing CSV import/export and in-app notifications remain the first integrations.

## 1. Transactional email — first external integration

Recommended provider to evaluate: Resend.

Initial use cases:
- Password reset and account verification.
- Workspace member invitations.
- Follow-up reminders and overdue notices.
- Optional daily/weekly owner summaries.

Current Resend published free allowance: 3,000 emails/month with a 100-email daily limit. The sender domain must be verified before sending normal production mail. Limits and terms can change; confirm them in the provider dashboard before implementation.

Required setup:
1. Create a Resend account.
2. Verify a domain the product owner controls and configure its DNS records.
3. Create an API key with the minimum required permissions.
4. Configure RESEND_API_KEY, EMAIL_FROM, and APP_URL as backend environment secrets.
5. Send a test message, verify delivery and bounce handling, then enable password reset/invites.
6. Add unsubscribe and notification-preference handling for non-essential messages.

No API key or verified sending domain is committed to this repository. Optional Resend delivery is now wired for lead and follow-up assignment notifications. Its current Free tier lists 3,000 emails/month, 100 emails/day, and 3 domains. Configure RESEND_API_KEY and EMAIL_FROM in the backend environment after verifying the sender domain. The current sender is best-effort: it does not yet persist delivery events or retry failed sends. Password reset, email verification, workspace invitations, and scheduled reminders are still not implemented.

## 2. WhatsApp — after pilot validation

Potential use cases:
- Capture an inquiry from a WhatsApp entry point.
- Send approved follow-up templates.
- Notify staff about assignments or due follow-ups.

Prerequisites:
- Meta Business Portfolio and WhatsApp Business Account.
- A phone number configured for the WhatsApp Business Platform.
- Meta developer app, access token, webhook verification, and approved message templates where required.
- A clear consent and opt-out policy for prospective students.

Do not build around unofficial WhatsApp Web automation or scrape personal chats. Confirm Meta's current messaging rules and per-market pricing before committing to the integration.

## 3. Instagram and Facebook lead capture — later

Consider Meta Lead Ads webhooks only after interviews show that target academies receive enough leads from those channels to justify setup. This requires a Meta app, business permissions, webhook subscription, and customer authorization. It is not currently connected.

## Integration order

1. Email verification, password recovery, and team invitations.
2. Scheduled email reminders with idempotency and delivery logs.
3. WhatsApp Cloud API, if pilot customers confirm demand.
4. Meta Lead Ads capture, if it is a recurring source among target academies.
5. Public API/webhooks or Zapier/Make only when requested by paying customers.

Every integration must be workspace-scoped, auditable, retry-safe, and optional when a customer has not connected it.
