# Project memory

## Product intent & audience

- Multi-tenant storefront/subscription platform with a customer-facing app and an admin dashboard.
- Audience: merchants (تجار) who submit subscription requests, and a single app owner/admin who approves or rejects them.
- Owner becomes sole admin via first account pressing the "I am the app owner (activate admin)" button in the dashboard's Admin tab; activation auto-extends the store's subscription per the chosen plan.

## Brand personality & voice

- Arabic UI; assistant communication in Arabic, concise and step-by-step.
- Guidance style: numbered setup instructions for the owner.

## Visual design & UX direction

- Dashboard includes an "الإدارة" (Admin) tab with a prominent "أنا مالك التطبيق (تفعيل الإدارة)" action button.
- Subscription page displays the app owner's Instagram handle for merchants; button actions surface explicit success/failure feedback (no silent failures).

## Decisions, constraints & rationale

- Database started empty; three migrations (core tables: stores/sections/categories, multi-ownership & storage, subscriptions/admin) applied in order with full protective permissions (RLS).
- Admin model: single admin, claimable via one-time "first account wins" activation button rather than pre-seeded credentials.
- Instagram handle is now the owner's real handle: **zakaria.ahmed.zakaria** (replaced earlier placeholder).
- Authentication is required for admin actions; secure storage/permissions enforced at the database level.

## Open questions & assumptions

- Assumption: first registered account + button press = intended owner; no secondary admin recovery path defined.
- Admin-approval workflow verified only via successful build; end-to-end testing with real merchant requests still pending.