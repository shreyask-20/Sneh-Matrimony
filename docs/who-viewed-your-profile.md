# Who Viewed Your Profile — Implementation Plan

Status: **Planned, not implemented**
Created: 2026-09-13
Scope: data model + write path + read API + plan-gated dashboard UI

## Problem

"Who viewed your profile" is advertised on the pricing and subscription
surfaces but does not exist anywhere in the codebase. There is no `ProfileView`
model among the 20 models in `prisma/schema.prisma`, no API route under
`app/api/`, no write on the profile page, and no UI anywhere.

A paying Gold or Platinum customer sees the perk listed and receives nothing.

### Where the perk is advertised

| File | Line | Copy |
|---|---|---|
| `lib/subscriptions.ts` | 26 | GOLD: "Who viewed your profile — 5" |
| `lib/subscriptions.ts` | 38 | PLATINUM: "Who viewed your profile — Unlimited" |
| `components/subscription/PlanCards.tsx` | 23 | comparison grid, tiers `["SILVER", "PLATINUM"]` |
| `components/subscription/SubscriptionOverlay.tsx` | 88 | comparison grid, tiers `["SILVER", "PLATINUM"]` |

### Existing copy mismatch

`subscriptions.ts` grants the perk to GOLD and PLATINUM. Both comparison grids
list tiers `["SILVER", "PLATINUM"]` and omit GOLD. Decision taken: fix the grids
to match `subscriptions.ts` by adding `"GOLD"`.

## Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Revisit behaviour | Refresh `viewedAt`, one row per viewer | Matches the `Shortlist` unique-pair pattern; keeps the table small and ordering meaningful |
| Viewer identity | Anonymous cards | Photo, age, city, profession, gender, viewedAt. No name, no user id. |
| Scope | Full build | Model, write, API, gated UI |

Viewer anonymity is the privacy-sensitive choice: omitting `id` as well as name
means there is no way to link a card back to a profile.

## 1. Data model

New model mirroring `Shortlist` (`prisma/schema.prisma:240`), the closest
existing analogue (unique pair + reverse index):

```prisma
model ProfileView {
  id        Int      @id @default(autoincrement)
  viewerId  String
  profileId String
  viewedAt  DateTime @default(now())

  viewer  User @relation("ProfileViewer", fields: [viewerId], references: [id], onDelete: Cascade)
  profile User @relation("ProfileViewed", fields: [profileId], references: [id], onDelete: Cascade)

  @@unique([viewerId, profileId])
  @@index([profileId, viewedAt])
}
```

`User` gains two back-references following the existing `ShortlistOwner` /
`ShortlistProfile` naming.

The composite index `[profileId, viewedAt]` serves the only read query — recent
viewers of my profile, newest first — so no sort step is needed.

Migration adds the table and both indexes. No backfill; no historical data exists.

## 2. Write path

Record the view in `app/profiles/[id]/page.tsx`, where viewer and profile are
already resolved (lines 99-108 and 121).

Upsert keyed on `(viewerId, profileId)` with `update: { viewedAt: new Date() }`.

### Conditions before recording (all server-side)

- Not self-view. Line 91 already redirects `currentUserId === id`; keep as
  belt-and-braces.
- Viewer approved; profile approved and visible.
- Neither user has blocked the other.

The block check is the one most easily missed. `app/api/block/route.ts` is a
working block feature, so without this a blocked user would keep appearing in
someone's viewer list — a privacy leak in a harassment-adjacent path.

No gender or mutual-interest requirement.

### Failure isolation

The write must never block the page render. Wrap it to log and continue on
failure: a broken view counter must not break profile viewing.

## 3. Read path

New `GET /api/profile-views`, auth shape copied from `app/api/block/route.ts`
(`getToken` from `next-auth/jwt`, 401 without a user).

### Plan gating

Resolved via `getActiveSubscription` (`lib/subscription-status.ts:4`):

| Plan | Viewer limit |
|---|---|
| None | 0 — feature unavailable |
| SILVER | 0 — not in the perk list |
| GOLD | 5 |
| PLATINUM | unlimited |

Limits live in `lib/subscriptions.ts` as a new exported map so the pricing page,
the API, and the UI read one source of truth. Not hardcoded in the route.

### Response shape

Total count plus the first N viewer cards, each limited to:

- photo (approved only)
- age
- city
- profession
- gender
- viewedAt

Explicitly excluded: `id`, `name`, `firstName`, `lastName`.

### Filtering

Exclude rows whose viewer is no longer approved, has been soft-deleted
(`deletedAt`), or who has blocked the profile owner since viewing.

## 4. UI

New dashboard section in `app/dashboard/page.tsx`, following `InterestBoard`
(`app/dashboard/InterestBoard.tsx`) as the closest existing pattern — client
component, `Intl.DateTimeFormat` for dates, cards in a grid.

Three states:

1. **Unavailable** — no eligible plan, with an upgrade link to `/subscribe`
2. **Empty** — eligible, no views yet
3. **List** — the viewer cards

Gold shows a "N of 5 used" style count. Platinum shows no cap.

Use `AgeDisplay` (`components/shared/AgeDisplay.tsx`) rather than recomputing
age inline — it is the app's existing hydration-safe way to render it.

## 5. Copy fix

Add `"GOLD"` to the tiers arrays at:

- `components/subscription/PlanCards.tsx:23`
- `components/subscription/SubscriptionOverlay.tsx:88`

## 6. Tests

`lib/profile-views-limit.ts` as a pure module, unit-tested for the three plan
tiers plus over-limit and boundary cases — same approach as
`lib/refundPolicy.test.ts`.

Verification: `npx tsc --noEmit`, `npx vitest run`, `npm run build`.

The Playwright suite under `tests/api-live/` needs a live database and Razorpay
keys and cannot be run here.

## Open item: Silver

`subscriptions.ts` never grants this perk to Silver, but the current comparison
grids advertise it to Silver buyers. Fixing the grids to match makes that
mismatch more visible, not less — Silver will show an empty column in the grid.

Option chosen for now: fix the grids, leaving Silver without the feature. If
Silver should have it, add it to all three surfaces instead.

## Consequences worth accepting up front

- **Views are recorded for all viewers, gated only on read.** A free user's view
  creates a row the owner may never be entitled to see. This is deliberate — data
  exists the moment someone upgrades — but the table grows with traffic that
  cannot be monetised directly.
- **The count is distinct people, not visits.** Because `viewedAt` refreshes,
  ordering is by most recent and the number shown is a unique-viewer count.
- **No notification or unread badge.** Out of scope. Additive later from the same
  table.

## Dependencies and sequencing

1. Pending migrations must be applied first: `20260912000000_add_user_state` and
   `20260913000000_add_payment_paid_at`. Run `npx prisma migrate deploy`.
2. This plan adds a third migration on top of those.
3. The `paidAt` work in `lib/payment-fulfillment.ts` is unrelated but unapplied.

## Reference: existing patterns to copy

| Concern | Source |
|---|---|
| Unique-pair model + index | `Shortlist`, `prisma/schema.prisma:240` |
| Upsert on repeat visit | `app/api/block/route.ts:74` |
| Route auth via JWT | `app/api/block/route.ts:8` |
| Active subscription lookup | `lib/subscription-status.ts:4` |
| Gated dashboard section | `app/dashboard/InterestBoard.tsx` |
| Card grid + date formatting | `app/dashboard/InterestBoard.tsx:30` |
| Hydration-safe age | `components/shared/AgeDisplay.tsx` |
| Approved-photo-only select | `app/dashboard/page.tsx:169` |
| Pure limit helper + unit test | `lib/refundPolicy.ts`, `lib/refundPolicy.test.ts` |
| Plan perks source | `lib/subscriptions.ts:8` |