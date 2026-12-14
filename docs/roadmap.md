---
app: tour
name: Tour Manager OS
stage: beta
url: https://tour.witus.online
updated: 2026-12-14
---

## Live now
- Digital advance sheets and auto-generated daily itineraries
- Tour money: expenses, revenue, P&L, cost splitting, member loans, settlement PDF, receipt scanning
- Show-day app with schedule, venue, hotel and tap-to-call
- Organizations with modules switched on per team
- Merch store, tour-exclusive drops and fan engagement
- Ticketing with an offline scanner cache
- Fan photo sharing with moderation
- Academy with courses, video lessons and certificates
- Production bible, stage plots, call sheets and rider checklists
- Venue network with photos, map and tech documents
- Multi-act touring with cross-act messaging and festival mode
- Wellness: days-off planner and burnout detection
- Public API with an OpenAPI spec, and white-label theming

## In progress
- Sign in with WitUS (branch feat/witus-sign-in)
- Migrations applied by CI on merge, with a migration ledger and a fresh database password each run (branch feat/migrate-workflow)
- Sign-up checks the email with the WitUS Inbox's rule before the account is made (branch fix/signup-inbox-email-check, task 55)

## Next
- Finish and turn on Sign in with WitUS

## Backlog
- Outlook connected email (Gmail is done)
- Wearable data through CentenarianOS
- Charts on the admin dashboard

## Blocked on
- Push notification keys (task 29)
- Stripe Connect on the platform account (task 31)
- Apple Wallet and Google Wallet credentials (tasks 33 and 37)
- Google OAuth client for Gmail send-as (task 35)
- Auth email through Mailgun SMTP (task 39)
- WitUS Inbox source registration (task 11)
- Error-monitoring DSN and uptime monitor (tasks 44 and 47)
