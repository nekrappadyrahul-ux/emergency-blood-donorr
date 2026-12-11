# TASK_CHECKLIST.md — Blood Connector Full Interactive DEMO

Status Legend: `[x]` Done

## Phase 1: Inspect & Data Layer (`demoStore`, `services/api.ts`, Seed Data)
- [x] Inspect existing BloodConnect codebase, git state (`c9df010`), and clean up orphaned merge files
- [x] Install `leaflet` and `@types/leaflet`
- [x] Expand `src/types.ts` for `demoStore` (`users`, `donors`, `patients`, `hospitals`, `bloodStock`, `requests` 5-stage statuses, `donations`, `notifications`, `liveEvents`, `authSession`)
- [x] Create Karnataka seed data (`Sullia`, `Puttur`, `Mangaluru`, `Bengaluru`, `Mysuru`, `Madikeri`, `Udupi`: 6 hospitals, 25 donors across all 8 groups, 6 requests, 10 past donations, live events, unread notifications)
- [x] Create `src/services/api.ts` + `demoStore` in `localStorage` with 300–650ms async delays, cross-tab `window.addEventListener('storage', ...)` sync, and `resetDemoData()`
- [x] Refactor `src/context/BloodConnectContext.tsx` to consume `services/api.ts`

## Phase 2: Logins & Protected Routes
- [x] Upgrade `AuthPage.tsx` with 6 auto-focus OTP boxes, 30s resend timer, `"Demo OTP: 123456"` toast, shake animation on wrong OTP, first-time user quick profile setup, and returning-number skip
- [x] Add separate Hospital Login view/route (`/hospital-login`) with visible credentials (`hospital@demo.com` / `demo123`) and `"Demo Login"` button
- [x] Enforce protected routes per session role and logout confirmation dialog clearing session only

## Phase 3: App Shell & Header (Patient / Donor / Hospital)
- [x] Upgrade `Navbar.tsx` & `App.tsx` with heartbeat blood-drop logo, animated sliding pill `PATIENT / DONOR` switch, notification bell badge, dark/light mode toggle, avatar menu (Profile, Reset demo data, Logout)
- [x] Responsive navigation: mobile bottom nav (`<640px`), multi-column desktop dashboard (`>1024px`), slide/fade mode transitions

## Phase 4: Patient Mode
- [x] Home dashboard (greeting, `"Request Blood"` CTA, active request live card, availability stats)
- [x] 8-blood-group grid (`A+`..`O-`) with nearby hospital units + compatible donor counts and drilldown lists (masked phone `+91 98XXX XX123`, `"Request"` button)
- [x] Interactive ABO/Rh compatibility helper
- [x] Request Blood modal & 5-stage animated timeline (`Requested` → `Donor Matched` → `Donor On The Way` → `Donated at Hospital` → `Fulfilled`)
- [x] `"Donate / Add a Donor"` flow registering external donor donations on patient's behalf (optionally linked to open request)

## Phase 5: Donor Mode Upgrade
- [x] Restyled Donor dashboard with availability toggle, 90-day eligibility card, and count-up donation/impact metrics
- [x] Compatible requests feed sorted by urgency then distance, pulsing critical badge, `"I'll Donate"` hospital + time picker
- [x] `"Donating Now"` live feed, `"I'm Donating Now"` location broadcast, and donation history with badges

## Phase 6: Hospital Portal
- [x] 8 blood-group stock cards with Critical/Low/Good bars, inline `+/-` controls, stock modal, and `"We Have Blood Available"` broadcast
- [x] Mini stock distribution chart, scheduled donors list, today's donations metric, request workflow progression, and `"Post Urgent Need"` broadcast

## Phase 7: Map (Patient, Donor, Hospital)
- [x] Interactive Leaflet + OpenStreetMap map with auto-center, legend, blood group & marker type filters (donors, live donations, hospitals with live stock popup, requests)
- [x] Animated flowing dashed connecting line (`Donor → Hospital → Patient`) for matched/en-route requests
- [x] Mobile collapsible bottom sheet & desktop side-by-side split view

## Phase 8: Notifications & Live Simulation
- [x] Desktop notification dropdown & mobile full-screen sheet with unread badge, `"Mark all read"`, click-to-navigate, and toast pop-ups
- [x] 15–25s Live Simulation engine generating Karnataka events with pause/resume toggle

## Phase 9: Animation Polish, Responsive & Final QA
- [x] Hero network SVG animation, heartbeat logo, skeleton loaders, count-up numbers, blood-drop fill success modal, `prefers-reduced-motion` support
- [x] Verified `tsc --noEmit`, `vite build`, live browser flows, zero console errors, and responsive layout at `375px`, `768px`, and `1440px`
