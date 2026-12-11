# PROJECT_STATUS.md

## Current Status
BloodConnect has been upgraded in-place to use **Supabase** (Postgres, Email OTP Auth, role-based RLS, Realtime, atomic RPCs) and **Leaflet + OpenStreetMap**, replacing all `localStorage` state and demo OTP logic while preserving the existing BloodConnect design and workflows.

## Key Implemented Capabilities
- `supabase/schema.sql`: Full relational schema (`users`, `donor_profiles`, `hospitals`, `inventory`, `blood_requests`, `notifications`), role-based RLS policies, server-side 500m–1km donor coordinate offset trigger, rate-limiting (5 requests / 15 min), component-specific SQL compatibility + 90/120-day sex-based recovery checks, and Realtime publication.
- `supabase/seed.sql`: 5 verified hospitals & 20 donors around Sullia and Mangaluru.
- `src/data/compatibility.ts`: Component-specific rules (`Red Blood Cells`, `Plasma` reverse ABO, `Whole Blood` same ABO + compatible Rh, `Platelets` hospital confirmation), 90/120-day sex-based recovery calculation, Haversine distance, phone & age validation.
- `src/lib/supabase.ts` & `src/context/BloodConnectContext.tsx`: Supabase Auth (Email OTP), Realtime subscriptions, RPC execution, and donor phone reveal after acceptance (`get_accepted_donor_contact`).
- `src/components/Map/BloodMap.tsx`: Interactive Leaflet + OpenStreetMap showing exact hospital pins with stock and privacy-offset donor pins.
- `src/components/Auth/EmailOtpAuth.tsx`: Real Supabase Email OTP sign-in & verification UI.
- Updated `PatientView`, `EmergencyRequestModal`, `RequestTracker`, `DonorView`, `DonorRequestDetailModal`, `HospitalView`, `InventoryUpdateModal`, `Navbar`, `NotificationsModal`, `NotificationToast`, and `App.tsx`.

## Next Steps for Deployment
1. Execute `supabase/schema.sql` and `supabase/seed.sql` in your Supabase SQL Editor.
2. Create `.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Run `npm run dev` to test live Email OTP, Realtime, and Leaflet map flows, or deploy to Vercel.
