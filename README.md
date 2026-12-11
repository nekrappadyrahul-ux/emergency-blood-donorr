# BloodConnect

BloodConnect is a responsive patient, donor, and hospital emergency blood request application.

## Database Setup

1. Copy `.env.example` to `.env`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Run `supabase/schema.sql` in the Supabase SQL Editor.
4. Run `supabase/required_changes.sql` to add patient fields and the five-stage request lifecycle.
5. Configure a Supabase SMS provider if phone OTP login is used.
6. Create verified hospital accounts and set each hospital's `email` and `user_id`.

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
