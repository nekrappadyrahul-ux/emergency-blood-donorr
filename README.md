# BloodConnect

BloodConnect is a responsive patient, donor, and hospital emergency blood request application.

## Database Setup

1. Copy `.env.example` to `.env`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Run `supabase/schema.sql` in the Supabase SQL Editor.
4. Run `supabase/required_changes.sql` to add patient fields and the five-stage request lifecycle.
5. Enable Supabase Anonymous Sign-In for the demo session flow.
6. Create the verified hospital records shown in the hospital picker.

## Demo Login

- Patient/Donor: enter any 10-digit mobile number and use OTP `123456`.
- Hospital: select a hospital and use password `hospital123`.

These are demo-only credentials. They do not send SMS messages or require external hospital authentication services. Data is still stored and updated through Supabase.

## Development

```bash
npm install
npm run dev
npm run lint
npm run build
```

## Data Model

The application uses Supabase for:

- Patient registration and login
- Patient name, phone, and blood group
- Verified hospitals
- Emergency blood requests
- Hospital-specific request access
- Live request status updates
- Inventory and notifications

Requests use these stages:

1. Request Submitted
2. Hospital Notified
3. Request Approved
4. On The Way
5. Completed

The application contains no seed patients, donors, hospitals, requests, or statistics.
