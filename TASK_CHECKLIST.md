# TASK_CHECKLIST.md

- [x] Inspect existing BloodConnect project structure and preserve UI/UX design
- [x] Install `@supabase/supabase-js`, `leaflet`, and `@types/leaflet`
- [x] Create `supabase/schema.sql` with tables, RLS policies, server-side 500m-1km donor geo-offset trigger, rate limiting, and atomic RPCs
- [x] Create `supabase/seed.sql` with 5 verified hospitals and 20 donors around Sullia & Mangaluru
- [x] Implement component-specific compatibility (Red Cells, Plasma reverse ABO, Whole Blood, Platelets) and 90/120-day sex-based donation gap in `src/data/compatibility.ts`
- [x] Replace `localStorage` and demo OTP with Supabase Auth (Email OTP), Postgres, and Realtime in `src/context/BloodConnectContext.tsx`
- [x] Build `BloodMap.tsx` using Leaflet + OpenStreetMap with exact hospital pins and approximate donor pins
- [x] Update Patient, Donor, and Hospital views (including manual Supabase verification gate for hospitals and post-acceptance donor phone reveal)
- [x] Add "not a medical decision system" disclaimer, loading/empty/error states, and input validation
- [x] Add unit tests (`src/data/compatibility.test.ts`) and run typecheck, tests, and production build
- [x] Document SQL setup and Vercel deployment steps in `README.md`
