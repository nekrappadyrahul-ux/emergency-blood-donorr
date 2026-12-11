# 🩸 BloodConnect

> **"Find available blood nearby and quickly connect a patient with a verified hospital or donor."**

BloodConnect is a React/Vite blood-request demonstration platform. The current MVP uses centralized React Context and browser `localStorage`; it is not a real medical service and must not be presented as verified live blood availability.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ or later
- npm or bun

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Build for Production
```bash
npm run build
```

The development server runs at `http://localhost:3000`.

## Current Verification

- `npm run build` passes.
- `npm run lint` currently fails because orphaned merge artifacts remain:
  - `src/lib/supabase.ts`
  - `src/components/Auth/EmailOtpAuth.tsx`
  - `src/components/Map/BloodMap.tsx`
  - `src/data/compatibility.test.ts`

The application shell and MVP views build because those orphaned files are not imported.

## Demo Login

- Patient/Donor phone login: enter any valid 10-digit mobile number.
- Demo OTP: `123456`.
- Hospital login: select a hospital and continue with the existing demo flow.

Do not enter real medical, patient, donor, or hospital data into this demonstration.

## Data and Synchronization

- MVP state is stored in browser `localStorage`.
- Demo state includes role session, inventory, donors, requests, notifications, and active tracking request.
- Persistence is same-browser only. A real database and authenticated backend are required for cross-device synchronization.
- The full target architecture is documented in `IMPLEMENTATION_STATUS.md`, `PROJECT_STATUS.md`, `TASK_CHECKLIST.md`, and `HANDOFF_CONTINUATION.md`.

---

## 📱 User Roles & Capabilities

### 1. 👤 Patient (Recipient / Attendant)
- **Phone Login**: Fast phone verification using a 6-digit demo OTP (`123456`).
- **Search Blood Inventory**: Search by blood group (A+, A-, B+, B-, O+, O-, AB+, AB-), component (*Red Blood Cells, Whole Blood, Platelets, Plasma*), units needed, and location.
- **Nearby Real-Time Stock**: View live hospital stocks with distance in km, unit counts, and real-time update timestamps.
- **Emergency Broadcast**: Create urgent blood requests with required-by urgency levels.
- **Live 4-Stage Request Tracker**: Track order progression from `Request Created` → `Donor/Hospital Found` → `Confirmation Pending` → `Fulfilled` with instant hotline calling.

### 2. 🩸 Voluntary Donor (e.g. Rahul • O+)
- **Availability Switch**: Toggle between `🟢 AVAILABLE` and `⚪ NOT AVAILABLE` to control emergency broadcast reception.
- **Matching Engine**: Automated compatibility filtering based on ABO/Rh compatibility, distance radius (5–10 km), and 90-day donation interval rules.
- **Urgent Request Alert**: Inspect request details (hospital, distance, urgency) and Accept or Decline.
- **Donor Privacy Guard**: Donor's personal phone number is never exposed publicly; hospital and routing information are revealed upon verification.

### 3. 🏥 Hospital / Blood Bank Staff (e.g. City Hospital)
- **Verified Center Portal**: View institution-wide inventory status.
- **Quick-Tap Inventory Matrix**: Tap any blood group to immediately adjust unit counts and save with an automatic timestamp.
- **Emergency Transfusion Queue**: Monitor active inbound requests, verify matched donor responses, confirm blood reserves, and dispense units to complete fulfillment.

---

## 🛠️ Tech Stack
- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Architecture**: Context API state store simulating real-time WebSockets and Firebase Cloud Messaging (FCM) notifications.

## Sign-in preview

The app now opens with a dedicated sign-in page. Choose **Donor / Patient** and then select Patient or Donor, or choose **Hospital** to sign in as a listed hospital/blood bank. Enter a 10-digit mobile number and continue to the verification step.

- Demo OTP: `123456`
- Donor accounts also choose a blood group.
- Hospital accounts select a hospital/blood bank from the list.
- Sign-in and OTP delivery are simulated in this frontend MVP. Real SMS OTP requires a backend, server-side OTP verification, and an SMS provider; do not use this demo flow as production authentication.

To run locally, install dependencies with `npm install` and start Vite with `npm run dev`.
