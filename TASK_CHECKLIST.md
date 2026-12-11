# TASK_CHECKLIST.md — Blood Connector Full Interactive DEMO

Status Legend: `[x]` Done | `[~]` Partially Present in MVP (Needs Upgrade/Wiring) | `[ ]` Remaining

## Phase 1: Inspect & Data Layer (`demoStore`, `services/api.ts`, Seed Data)
- [x] Inspect existing BloodConnect codebase, git state (`c9df010`), and build/lint baseline
- [ ] Resolve/remove or replace orphaned `tsc --noEmit` conflicts (`EmailOtpAuth.tsx`, `supabase.ts`, `compatibility.test.ts`, and update `BloodMap.tsx` + `types.ts`)
- [ ] Install `leaflet` and `@types/leaflet` (`npm install leaflet @types/leaflet`)
- [ ] Expand `src/types.ts` for `demoStore` (`users`, `donors`, `patients`, `hospitals`, `bloodStock`, `requests` 5-stage statuses, `donations`, `notifications`, `liveEvents`, `authSession`)
- [ ] Create Karnataka seed data (`Sullia`, `Puttur`, `Mangaluru`, `Bengaluru`, `Mysuru`, `Madikeri`, `Udupi`: ~6 hospitals, ~25 Indian-named donors across all 8 groups, ~6 open requests, ~10 past donations, unread notifications)
- [ ] Create `src/services/api.ts` + `demoStore` in `localStorage` with 300–800ms async delays, cross-tab `window.addEventListener('storage', ...)` sync, and `resetDemoData()`
- [ ] Refactor `src/context/BloodConnectContext.tsx` to consume `services/api.ts` and expose loading/error states + live sync

## Phase 2: Logins & Protected Routing
- [~] Upgrade `AuthPage.tsx` (existing 10-digit + OTP `123456` exists) → 6 auto-focus OTP boxes, 30s resend timer, `"Demo OTP: 123456"` toast, shake animation on wrong OTP, first-time user quick profile setup (name, blood group, age, city, "Use my location" demo button, "Available to donate" toggle), returning numbers skip setup
- [ ] Create separate Hospital Login view/route (`hospital@demo.com` / `demo123` + visible credentials + "Demo Login" quick button)
- [ ] Enforce protected routes/guards (Patient/Donor session vs. Hospital session; logout confirm dialog clearing session only)

## Phase 3: App Shell & Header (Patient / Donor)
- [~] Upgrade `Navbar.tsx` and `App.tsx` → logo + heartbeat pulse, centered animated sliding pill `PATIENT / DONOR` switch, notification bell with unread badge, avatar menu (Profile, Reset demo data, Logout), light/dark mode toggle
- [ ] Implement responsive shell: mobile top bar + switch + bottom navigation (`Home`, `Map`, `Activity`, `Profile`) at `<640px`; multi-column desktop dashboard nav at `>1024px`
- [ ] Add smooth slide/fade transition when switching Patient ↔ Donor while preserving logged-in user

## Phase 4: Patient Mode
- [~] Upgrade `PatientView.tsx` → Home (greeting, prominent "Request Blood" button, active requests with live status, nearby availability summary)
- [ ] Build 8-blood-group grid (`A+`..`O-`) showing nearby hospital units + available donor counts; tap group → hospitals with stock + compatible donors (masked phone `+91 98XXX XX123`, distance, last donated, "Request" button)
- [ ] Add interactive ABO/Rh compatibility helper
- [~] Upgrade `EmergencyRequestModal.tsx` & `RequestTracker.tsx` → 5-stage animated timeline (`Requested` → `Donor Matched` → `Donor On The Way` → `Donated at Hospital` → `Fulfilled`) + success drop-fill animation
- [ ] Add "Donate / Add a Donor" form inside Patient Mode (registers donation under external donor details, optionally linked to patient's open request; appears in Donor activity, Hospital portal & Map)

## Phase 5: Donor Mode Upgrade
- [~] Restyle & upgrade `DonorView.tsx` + `DonorRequestDetailModal.tsx` to new design system
- [ ] Add eligibility card (next eligible date, 90-day rule), count-up stats (`totalDonations`, `livesImpacted`)
- [ ] Upgrade Requests feed: compatible requests sorted by urgency then distance, critical pulse, `"I'll Donate"` with hospital + time picker
- [ ] Add `"Donating Now"` live feed + `"I'm Donating Now"` button (pick/use location → creates live pulsing donation event on all maps/feeds)
- [ ] Add donation history + achievement badges (`First Donation`, `5x Hero`, `Life Saver`, etc.)

## Phase 6: Hospital Portal
- [~] Upgrade `HospitalView.tsx` + `InventoryUpdateModal.tsx` → 8 blood-group stock cards with Critical/Low/Good level bars, scheduled donors, today's donations, mini charts
- [ ] Add `+/-` stock controls & `"We have blood available"` quick broadcast (instantly updates Patient grid, Donor view, Map popup, and sends notification)
- [ ] Upgrade request workflow: accept/assign, mark donor arrived, mark donated/fulfilled (syncs to Patient & Donor timelines)
- [ ] Add `"Post urgent need"` form (broadcasts pulsing critical request + notification)

## Phase 7: Map (Patient, Donor, Hospital)
- [~] Upgrade `src/components/Map/BloodMap.tsx` with Leaflet + OpenStreetMap tiles (free, no API key), auto-center on user location (fallback Karnataka)
- [ ] Add marker types, legend & filters (blood group, marker type): green donors, red pulsing live donations, blue hospitals with live stock popup, orange/red blood requests
- [ ] Add animated flowing dashed connecting line (`Donor → Hospital → Patient`) when a donor accepts a request
- [ ] Responsive layout: full-screen map + draggable bottom sheet on mobile; split view (map + list) on desktop

## Phase 8: Notifications & Live Simulation
- [~] Upgrade `NotificationsModal.tsx` & `NotificationToast.tsx` → desktop bell dropdown / mobile full-screen sheet, `"Mark all read"`, tap notification → opens related screen
- [ ] Add 15–25s Live Simulation engine (random realistic Karnataka events: live donation, hospital stock change, new request) + pause/resume toggle

## Phase 9: Animation Polish, Responsive & Final QA
- [ ] Add signature animations (hero network SVG/CSS node graph, heartbeat logo, skeleton loaders, count-up numbers, blood-drop fill success) respecting `prefers-reduced-motion`
- [ ] Verify empty, loading, and error states across all views
- [ ] Verify responsive layout at `375px`, `768px`, and `1440px` (tap targets ≥44px, zero horizontal scroll)
- [ ] Verify `npm run lint` (`tsc --noEmit`), `npm run build`, and zero browser console errors
