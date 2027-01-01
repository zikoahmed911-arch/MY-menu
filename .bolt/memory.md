# Project memory

## Product intent & audience

- Multi-tenant storefront/subscription platform (likely e-commerce/subscription management) with a customer-facing app and an admin dashboard.
- Audience: merchants (تجار) who submit subscription requests, and a single app owner/admin who approves or rejects them.
- Owner requested becoming the sole admin of the project; first account to press the "I am the app owner (activate admin)" button in the dashboard's Admin tab becomes the admin.
- Admin approves/activates merchant subscription requests; activation auto-extends the store's subscription per the chosen plan.

## Brand personality & voice

- Arabic UI; assistant communication in Arabic, concise and step-by-step.
- Guidance style: numbered setup instructions for the owner.

## Visual design & UX direction

- Dashboard includes an "الإدارة" (Admin) tab with a prominent "أنا مالك التطبيق (تفعيل الإدارة)" action button.
- Subscription page displays the app owner's Instagram handle for merchants; button actions surface explicit success/failure feedback (no silent failures).

## Decisions, constraints & rationale

- Database starts empty; three migrations (core tables: stores/sections/categories, multi-ownership & storage, subscriptions/admin) were applied in order with full protective permissions (RLS).
- Admin model: single admin, claimable via one-time "first account wins" activation button rather than pre-seeded credentials.
- Fixed bug in subscription page preventing the Instagram handle from displaying.
- Instagram handle is a temporary placeholder; must be replaced with the owner's real handle once provided.
- Authentication is required for admin actions; secure storage/permissions enforced at the database level.

## Open questions & assumptions

- Owner's actual Instagram handle not yet provided — currently a placeholder pending replacement.
- Assumption: first registered account + button press = intended owner; no secondary admin recovery path defined.
- Admin-approval workflow verified only via successful build; end-to-end testing with real merchant requests still pending.