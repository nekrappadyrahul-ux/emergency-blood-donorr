# BloodConnect - Exact Continuation Prompt

Start a new session by copying and pasting the prompt below.

```text
Continue implementing PROJECT: Blood Connector - Full Interactive DEMO (Patient, Donor, Hospital) in:
d:\rahul nekrappady\...RAHUL PROJECT\bloodconnect-project\bloodconnect

Before editing, read these repository files:
1. PROJECT_STATUS.md
2. TASK_CHECKLIST.md
3. HANDOFF_CONTINUATION.md
4. IMPLEMENTATION_STATUS.md
5. CONTINUATION_PROMPT.md

Exact state:
- Branch: main
- HEAD: c9df010134f5c51d479c3266720e6e37c22c6bb9
- Remote: https://github.com/nekrappadyrahul-ux/emergency-blood-donorr.git
- The original BloodConnect MVP has been inspected and preserved.
- Partial Phase 1 implementation has started.
- Leaflet and @types/leaflet are installed.
- Orphaned Supabase, Email OTP, and compatibility test files have been deleted.
- src/types.ts, src/data/compatibility.ts, and src/data/locations.ts were partially expanded.
- npm run build passes.
- npm run lint now fails on migrations introduced by partial type expansion:
  legacy status/urgency values
  missing NotificationItem category fields
  missing PublicDonorPin export
  seed objects missing new required Hospital/Donor fields

Do not re-inspect or rewrite the whole project. Preserve and upgrade:
src/App.tsx
src/context/BloodConnectContext.tsx
src/types.ts
src/data/initialData.ts
src/data/compatibility.ts
src/components/Auth/AuthPage.tsx
src/components/Navbar.tsx
src/components/Patient/*
src/components/Donor/*
src/components/Hospital/*
src/components/NotificationsModal.tsx
src/components/NotificationToast.tsx

Architecture:
- Use localStorage plus src/services/api.ts for an asynchronous demo data service.
- Use window storage events or BroadcastChannel for same-browser cross-tab synchronization.
- Clearly state that no cross-device real-time backend is configured.
- Keep all existing working MVP behavior.
- Use sensible default values; do not ask for requirements questions.
- Use only Leaflet and OpenStreetMap unless an already installed dependency is better. No paid map key.

Build in this order:
1. CLEANUP AND DATA
   - Resolve/remove the four orphaned files.
   - Install leaflet and @types/leaflet.
   - Expand types for users, patients, donors, hospitals, blood stock, 5-stage requests, donations, notifications, live events, and auth sessions.
   - Create src/services/api.ts and a versioned demoStore in localStorage.
   - Add 300-800ms async CRUD delays, cross-tab sync, resetDemoData, loading/error states, and seed data.
   - Add approximately 6 hospitals and 25 donors across Sullia, Puttur, Mangaluru, Bengaluru, Mysuru, Madikeri, and Udupi.

2. AUTHENTICATION
   - Upgrade shared Patient/Donor login to 10-digit mobile plus six OTP boxes.
   - OTP is 123456 for valid demo numbers.
   - Add resend timer, wrong-OTP shake/error, first-time profile setup, and protected role/session behavior.
   - Add separate hospital demo login with hospital@demo.com / demo123 and Demo Login action.

3. APP SHELL
   - Upgrade Navbar and App for logo pulse, sliding Patient/Donor role switch, notification badge, profile menu, reset/logout, and light/dark mode.
   - Mobile: top bar/switch plus bottom nav Home, Map, Activity, Profile.
   - Desktop: multi-column dashboard.

4. PATIENT
   - Build 8-blood-group grid, hospital stock/donor counts, ABO/Rh compatibility helper, blood request form, active requests, and 5-stage animated timeline.
   - Timeline: Requested -> Donor Matched -> Donor On The Way -> Donated at Hospital -> Fulfilled.
   - Add Become/Add Donor and on-behalf donation registration.

5. DONOR
   - Upgrade eligibility and availability, impact stats, compatible request feed, accept/donation time selection, live donating action, history, and badges.
   - Keep same account identity and role switching.

6. HOSPITAL
   - Upgrade 8 stock cards with level bars and plus/minus controls.
   - Add quick blood availability broadcast, incoming request workflow, mark arrived/donated/fulfilled, urgent need posting, and charts.

7. MAP
   - Use Leaflet/OpenStreetMap with fixed Karnataka demo coordinates.
   - Add green donor, red live donation, blue hospital, and orange/red request markers.
   - Add blood-group and marker filters, popups, legend, connecting line after acceptance, and mobile bottom sheet.
   - Mark approximate demo locations and never expose private addresses.

8. NOTIFICATIONS AND LIVE EVENTS
   - Upgrade dropdown/mobile sheet, unread badge, mark-all-read, click navigation, and toast popups.
   - Add 15-25 second live demo event simulation with pause/resume.

9. QA
   - Add loading, empty, error, validation, and reset states.
   - Respect prefers-reduced-motion.
   - Verify 375px, 768px, 1024px, and 1440px layouts.
   - Verify npm run lint, npm run build, key workflows, persistence, role switching, and console output.
   - Update IMPLEMENTATION_STATUS.md and TASK_CHECKLIST.md after every major phase.
   - Commit and push completed work to main only after verification.

Execution rules:
- Do actual source edits; do not stop at a plan.
- Preserve existing useful components.
- Do not leave essential TODOs.
- Save progress continuously.
- Never claim simulated records are real blood availability or medical eligibility.
- At the end, report what is implemented, preserved, demo credentials, start commands, limitations, verification, and latest commit.
```
