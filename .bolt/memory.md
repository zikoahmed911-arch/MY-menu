# Project memory

## Product intent & audience

- Multi-tenant storefront/menu subscription platform: customer-facing app + admin dashboard.
- Audience: merchants (تجار) who submit subscription requests with transfer proof, and a single app owner/admin who approves or rejects them.
- Owner becomes sole admin by pressing "أنا مالك التطبيق (تفعيل الإدارة)" in the dashboard's Admin tab with the first account; activation auto-extends the store's subscription per the chosen plan.

## Brand personality & voice

- Arabic UI; assistant communication in Arabic, concise and step-by-step.
- Guidance style: numbered setup instructions for the owner.

## Visual design & UX direction

- Dashboard has an "الإدارة" (Admin) tab with a prominent "أنا مالك التطبيق (تفعيل الإدارة)" action button.
- Subscription page shows the owner's Instagram handle; button actions surface explicit success/failure feedback (no silent failures).

## Decisions, constraints & rationale

- Database fully exists and is verified complete; do not recreate — check state first before offering to create it.
- Schema (5 tables): stores (name, link, logo, WhatsApp number, theme color, subscription end date), categories (per store), products (name, price, image, availability), subscription_requests (with transfer proof), admins.
- Three ordered migrations: core tables, multi-ownership & storage, subscriptions/admin — with full RLS permissions.
- RLS: merchants see/edit only their own store and products; public menu pages read-only for visitors; only admin sees/approves subscription requests.
- Admin model: single admin, claimable via one-time "first account wins" activation button, not pre-seeded credentials.
- Instagram handle is the owner's real handle: **zakaria.ahmed.zakaria**.
- Authentication required for admin actions; security enforced at database level.

## Open questions & assumptions

- Assumption: first registered account + button press = intended owner; no secondary admin recovery path defined.
- Admin-approval workflow verified via build and DB security audit; end-to-end testing with real merchant requests still pending.