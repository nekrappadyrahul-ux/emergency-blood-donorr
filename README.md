# 🩸 BloodConnect

> **"Find available blood nearby and quickly connect a patient with a verified hospital or eligible donor."**

BloodConnect is a mobile-friendly blood donation coordination web application powered by **React 19, TypeScript, Vite 6, Tailwind CSS 4, Supabase (Postgres, Email OTP Auth, Role-Based RLS, Realtime)**, and **Leaflet + OpenStreetMap**.

> ⚠️ **Disclaimer:** BloodConnect is a coordination tool and **not a medical decision system**. Always verify blood compatibility, cross-matching, and clinical fitness with a licensed blood bank or physician.

---

## ✨ Key Features

- **Supabase Email OTP Authentication**: Passwordless Email OTP verification (`signInWithOtp` + `verifyOtp`) replacing demo phone OTP and `localStorage`.
- **Role-Based Row-Level Security (RLS)**:
  - **Patients**: Search verified hospitals & stock, view approximate donor pins, submit rate-limited emergency requests (max 5 per 15 minutes), track 4-stage live progress, and cancel open requests.
  - **Donors**: Register with blood group, sex, age (18–65), area/GPS coordinates, last donation date, and consent; toggle availability; accept or decline compatible requests within 10 km.
  - **Hospitals**: Register blood bank details; **manual verification (`verified = true`) in Supabase** is enforced by RLS before inventory updates or request confirmations/fulfillment are allowed.
- **Donor Privacy Protection**:
  - Server-side Postgres trigger offsets donor coordinates by **500m–1km** into `approx_latitude` / `approx_longitude`.
  - Public map pins via `get_public_donor_pins()` expose only first name, blood group, availability, and approximate area.
  - Donor phone number is **never** sent to the browser until after the donor accepts a request (`get_accepted_donor_contact()`).
- **Component-Specific Compatibility & Donation Intervals**:
  - **Red Blood Cells**: Standard ABO + Rh matching.
  - **Plasma**: Reverse ABO matching (`AB` universal plasma donor, `O` universal plasma recipient).
  - **Whole Blood**: Same ABO group with compatible Rh.
  - **Platelets**: Flagged as requiring hospital blood bank confirmation.
  - **Recovery Gap**: **90 days** for men, **120 days** for women.
- **Interactive Leaflet + OpenStreetMap**:
  - Exact hospital pins with address, phone, and live component stock.
  - Approximate donor pins with 0.5–1 km privacy ring, radius filtering (`5 / 10 / 25 km`), `"Use my location"`, and Sullia / Mangaluru presets.

---

## 🛠️ Supabase Setup Steps

### 1. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. In **Authentication → Providers → Email**, make sure **Email** is enabled (and OTP / Magic Link sign-in is active).

### 2. Run SQL Schema & Seed Data
1. Open **SQL Editor → New Query** in Supabase.
2. Paste and run the full contents of [`supabase/schema.sql`](supabase/schema.sql).
   - Creates `users`, `donor_profiles`, `hospitals`, `inventory`, `blood_requests`, and `notifications`.
   - Adds RLS policies, the 500m–1km coordinate-offset trigger, rate-limiting, Realtime publication, and atomic RPCs.
3. Paste and run [`supabase/seed.sql`](supabase/seed.sql).
   - Seeds **5 verified hospitals** and **20 donors** around **Sullia** and **Mangaluru** (including eligible and recovery-period donors).

### 3. Configure Environment Variables
Copy `.env.example` to `.env` in the project root:

```env
VITE_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"
```

### 4. Manually Verify a New Hospital (Admin Step)
When a hospital staff user registers a new hospital from the UI, it starts with `verified = false` and RLS blocks inventory edits until manually verified in Supabase SQL Editor:

```sql
update public.hospitals
set verified = true
where id = '<hospital-uuid>';
```

---

## 🚀 Local Development & Verification

```bash
# Install dependencies
npm install

# Run TypeScript check
npm run lint

# Run compatibility & eligibility unit tests
npx tsx --test src/data/compatibility.test.ts

# Start dev server (http://localhost:3000)
npm run dev

# Build for production
npm run build
```

---

## 🌐 Deploying to Vercel

1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the project in **Vercel** (Framework Preset: **Vite**).
3. Set Build Command to `npm run build` and Output Directory to `dist`.
4. Add environment variables in **Vercel → Settings → Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. In Supabase **Authentication → URL Configuration**, add your Vercel deployment URL to **Site URL** and **Redirect URLs**.
6. Deploy!
