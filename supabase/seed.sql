-- BloodConnect Seed Data: 5 Verified Hospitals & 20 Donors around Sullia & Mangaluru
-- Run after supabase/schema.sql

-- 1. Seed Users (Hospitals + Donors)
insert into public.users (id, email, name, phone, role, verified) values
  ('10000000-0000-0000-0000-000000000001', 'kvg.bloodbank@bloodconnect.example', 'KVG Medical College Hospital', '+91 8257 232001', 'hospital', true),
  ('10000000-0000-0000-0000-000000000002', 'taluk.sullia@bloodconnect.example', 'Sullia Taluk Govt Hospital', '+91 8257 230240', 'hospital', true),
  ('10000000-0000-0000-0000-000000000003', 'wenlock.mangaluru@bloodconnect.example', 'Govt Wenlock District Hospital', '+91 824 2421244', 'hospital', true),
  ('10000000-0000-0000-0000-000000000004', 'kmc.mangaluru@bloodconnect.example', 'KMC Hospital Attavar', '+91 824 2444590', 'hospital', true),
  ('10000000-0000-0000-0000-000000000005', 'fathermuller.mangaluru@bloodconnect.example', 'Father Muller Medical College Hospital', '+91 824 2238000', 'hospital', true),

  ('20000000-0000-0000-0000-000000000001', 'rahul.sullia@bloodconnect.example', 'Rahul Gowda', '+91 98451 88201', 'donor', true),
  ('20000000-0000-0000-0000-000000000002', 'sneha.sullia@bloodconnect.example', 'Sneha Rao', '+91 98452 33402', 'donor', true),
  ('20000000-0000-0000-0000-000000000003', 'vikram.sullia@bloodconnect.example', 'Vikram Hegde', '+91 97410 99803', 'donor', true),
  ('20000000-0000-0000-0000-000000000004', 'ananya.sullia@bloodconnect.example', 'Ananya Shetty', '+91 99001 55604', 'donor', true),
  ('20000000-0000-0000-0000-000000000005', 'karthik.sullia@bloodconnect.example', 'Karthik Bhat', '+91 94480 33405', 'donor', true),
  ('20000000-0000-0000-0000-000000000006', 'megha.sullia@bloodconnect.example', 'Megha Rai', '+91 94481 22106', 'donor', true),
  ('20000000-0000-0000-0000-000000000007', 'arjun.sullia@bloodconnect.example', 'Arjun Poojary', '+91 98440 77807', 'donor', true),
  ('20000000-0000-0000-0000-000000000008', 'divya.sullia@bloodconnect.example', 'Divya Alva', '+91 99802 11908', 'donor', true),
  ('20000000-0000-0000-0000-000000000009', 'suresh.sullia@bloodconnect.example', 'Suresh Nayak', '+91 98455 66709', 'donor', true),
  ('20000000-0000-0000-0000-000000000010', 'pooja.sullia@bloodconnect.example', 'Pooja Kamath', '+91 97312 44510', 'donor', true),
  ('20000000-0000-0000-0000-000000000011', 'rohan.mangaluru@bloodconnect.example', 'Rohan Dsouza', '+91 98450 10111', 'donor', true),
  ('20000000-0000-0000-0000-000000000012', 'kavya.mangaluru@bloodconnect.example', 'Kavya Shenoy', '+91 98451 10212', 'donor', true),
  ('20000000-0000-0000-0000-000000000013', 'nikhil.mangaluru@bloodconnect.example', 'Nikhil Pai', '+91 98452 10313', 'donor', true),
  ('20000000-0000-0000-0000-000000000014', 'shreya.mangaluru@bloodconnect.example', 'Shreya Kini', '+91 98453 10414', 'donor', true),
  ('20000000-0000-0000-0000-000000000015', 'prashanth.mangaluru@bloodconnect.example', 'Prashanth Amin', '+91 98454 10515', 'donor', true),
  ('20000000-0000-0000-0000-000000000016', 'deepa.mangaluru@bloodconnect.example', 'Deepa Prabhu', '+91 98455 10616', 'donor', true),
  ('20000000-0000-0000-0000-000000000017', 'varun.mangaluru@bloodconnect.example', 'Varun Bhandary', '+91 98456 10717', 'donor', true),
  ('20000000-0000-0000-0000-000000000018', 'nandini.mangaluru@bloodconnect.example', 'Nandini Kulkarni', '+91 98457 10818', 'donor', true),
  ('20000000-0000-0000-0000-000000000019', 'ashwin.mangaluru@bloodconnect.example', 'Ashwin Bangera', '+91 98458 10919', 'donor', true),
  ('20000000-0000-0000-0000-000000000020', 'rashmi.mangaluru@bloodconnect.example', 'Rashmi Suvarna', '+91 98459 11020', 'donor', true)
on conflict (id) do nothing;

-- 2. Seed 5 Verified Hospitals & Blood Banks (Sullia & Mangaluru)
insert into public.hospitals (id, user_id, name, address, city, phone, latitude, longitude, verified) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'KVG Medical College Hospital', 'Kurunjibag, Sullia, Dakshina Kannada', 'Sullia', '+91 8257 232001', 12.5649, 75.3911, true),
  ('aaaaaaaa-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'Sullia Taluk Govt Hospital', 'Main Road, Near Bus Stand, Sullia', 'Sullia', '+91 8257 230240', 12.5592, 75.3875, true),
  ('aaaaaaaa-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', 'Govt Wenlock District Hospital', 'Hampankatta, Mangaluru', 'Mangaluru', '+91 824 2421244', 12.8673, 74.8430, true),
  ('aaaaaaaa-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000004', 'KMC Hospital Attavar', 'Attavar, Mangaluru', 'Mangaluru', '+91 824 2444590', 12.8639, 74.8469, true),
  ('aaaaaaaa-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000005', 'Father Muller Medical College Hospital', 'Kankanady, Mangaluru', 'Mangaluru', '+91 824 2238000', 12.8654, 74.8632, true)
on conflict (id) do nothing;

-- 3. Seed Inventory across Components (Red Blood Cells, Whole Blood, Platelets, Plasma)
insert into public.inventory (hospital_id, blood_group, component, units, updated_at) values
  -- KVG Sullia
  ('aaaaaaaa-0000-0000-0000-000000000001', 'O+', 'Red Blood Cells', 14, now() - interval '8 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'O-', 'Red Blood Cells', 2, now() - interval '25 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'A+', 'Red Blood Cells', 9, now() - interval '14 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'A-', 'Red Blood Cells', 1, now() - interval '50 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'B+', 'Red Blood Cells', 11, now() - interval '12 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'B-', 'Red Blood Cells', 0, now() - interval '2 hours'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'AB+', 'Red Blood Cells', 4, now() - interval '35 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'AB-', 'Red Blood Cells', 1, now() - interval '90 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'O+', 'Plasma', 6, now() - interval '20 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'AB+', 'Plasma', 3, now() - interval '40 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'O+', 'Whole Blood', 5, now() - interval '15 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'O+', 'Platelets', 4, now() - interval '10 minutes'),

  -- Sullia Taluk Govt Hospital
  ('aaaaaaaa-0000-0000-0000-000000000002', 'O+', 'Red Blood Cells', 6, now() - interval '18 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'A+', 'Red Blood Cells', 5, now() - interval '30 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'B+', 'Red Blood Cells', 4, now() - interval '45 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'O-', 'Red Blood Cells', 0, now() - interval '3 hours'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'B+', 'Whole Blood', 3, now() - interval '25 minutes'),

  -- Wenlock Mangaluru
  ('aaaaaaaa-0000-0000-0000-000000000003', 'O+', 'Red Blood Cells', 18, now() - interval '6 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'O-', 'Red Blood Cells', 3, now() - interval '19 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'A+', 'Red Blood Cells', 12, now() - interval '22 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'B+', 'Red Blood Cells', 14, now() - interval '11 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'AB+', 'Plasma', 7, now() - interval '15 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'A+', 'Platelets', 6, now() - interval '9 minutes'),

  -- KMC Attavar
  ('aaaaaaaa-0000-0000-0000-000000000004', 'O+', 'Red Blood Cells', 10, now() - interval '12 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'A-', 'Red Blood Cells', 3, now() - interval '28 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'B-', 'Red Blood Cells', 2, now() - interval '44 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'AB-', 'Plasma', 4, now() - interval '33 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'O+', 'Platelets', 8, now() - interval '7 minutes'),

  -- Father Muller
  ('aaaaaaaa-0000-0000-0000-000000000005', 'O+', 'Red Blood Cells', 9, now() - interval '16 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'B+', 'Red Blood Cells', 7, now() - interval '24 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'AB+', 'Red Blood Cells', 5, now() - interval '39 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'A+', 'Whole Blood', 4, now() - interval '21 minutes')
on conflict (hospital_id, blood_group, component) do nothing;

-- 4. Seed 20 Donors around Sullia & Mangaluru (trigger auto-computes approx_latitude & approx_longitude)
insert into public.donor_profiles (
  user_id, name, phone, blood_group, sex, age, available, location, latitude, longitude, last_donation_date, total_donations, consent_given, verified
) values
  ('20000000-0000-0000-0000-000000000001', 'Rahul Gowda', '+91 98451 88201', 'O+', 'male', 26, true, 'Kurunjibag, Sullia', 12.5635, 75.3905, current_date - 140, 5, true, true),
  ('20000000-0000-0000-0000-000000000002', 'Sneha Rao', '+91 98452 33402', 'O+', 'female', 24, true, 'Gandhinagar, Sullia', 12.5588, 75.3842, current_date - 150, 3, true, true),
  ('20000000-0000-0000-0000-000000000003', 'Vikram Hegde', '+91 97410 99803', 'B+', 'male', 31, true, 'Payaswini Nagar, Sullia', 12.5680, 75.3810, current_date - 110, 6, true, true),
  ('20000000-0000-0000-0000-000000000004', 'Ananya Shetty', '+91 99001 55604', 'O-', 'female', 28, true, 'Jattipalla, Sullia', 12.5540, 75.3960, current_date - 135, 4, true, true),
  ('20000000-0000-0000-0000-000000000005', 'Karthik Bhat', '+91 94480 33405', 'A+', 'male', 29, true, 'Bellare Road, Sullia', 12.5790, 75.3670, current_date - 100, 4, true, true),
  ('20000000-0000-0000-0000-000000000006', 'Megha Rai', '+91 94481 22106', 'AB+', 'female', 23, true, 'KVG Campus Area, Sullia', 12.5665, 75.3945, current_date - 160, 2, true, true),
  ('20000000-0000-0000-0000-000000000007', 'Arjun Poojary', '+91 98440 77807', 'A-', 'male', 34, true, 'Aranthodu, Sullia', 12.5480, 75.4050, current_date - 95, 7, true, true),
  ('20000000-0000-0000-0000-000000000008', 'Divya Alva', '+91 99802 11908', 'B-', 'female', 27, true, 'Sullia Town Center', 12.5610, 75.3880, current_date - 105, 2, true, true), -- female < 120 days: filtered out!
  ('20000000-0000-0000-0000-000000000009', 'Suresh Nayak', '+91 98455 66709', 'O+', 'male', 39, true, 'Aletty Road, Sullia', 12.5515, 75.3790, current_date - 45, 9, true, true), -- male < 90 days: filtered out!
  ('20000000-0000-0000-0000-000000000010', 'Pooja Kamath', '+91 97312 44510', 'AB-', 'female', 30, true, 'Kallugundi, Sullia', 12.5430, 75.4120, current_date - 180, 3, true, true),

  ('20000000-0000-0000-0000-000000000011', 'Rohan Dsouza', '+91 98450 10111', 'O+', 'male', 25, true, 'Hampankatta, Mangaluru', 12.8695, 74.8412, current_date - 125, 4, true, true),
  ('20000000-0000-0000-0000-000000000012', 'Kavya Shenoy', '+91 98451 10212', 'A+', 'female', 26, true, 'Kadri, Mangaluru', 12.8852, 74.8565, current_date - 145, 3, true, true),
  ('20000000-0000-0000-0000-000000000013', 'Nikhil Pai', '+91 98452 10313', 'B+', 'male', 32, true, 'Bejai, Mangaluru', 12.8891, 74.8438, current_date - 115, 6, true, true),
  ('20000000-0000-0000-0000-000000000014', 'Shreya Kini', '+91 98453 10414', 'O-', 'female', 29, true, 'Attavar, Mangaluru', 12.8615, 74.8485, current_date - 150, 5, true, true),
  ('20000000-0000-0000-0000-000000000015', 'Prashanth Amin', '+91 98454 10515', 'AB+', 'male', 35, true, 'Kankanady, Mangaluru', 12.8682, 74.8645, current_date - 130, 8, true, true),
  ('20000000-0000-0000-0000-000000000016', 'Deepa Prabhu', '+91 98455 10616', 'A-', 'female', 31, true, 'Falnir, Mangaluru', 12.8640, 74.8550, current_date - 130, 4, true, true),
  ('20000000-0000-0000-0000-000000000017', 'Varun Bhandary', '+91 98456 10717', 'B-', 'male', 28, true, 'Lalbagh, Mangaluru', 12.8835, 74.8380, current_date - 102, 3, true, true),
  ('20000000-0000-0000-0000-000000000018', 'Nandini Kulkarni', '+91 98457 10818', 'O+', 'female', 27, true, 'Kodialbail, Mangaluru', 12.8758, 74.8396, current_date - 165, 2, true, true),
  ('20000000-0000-0000-0000-000000000019', 'Ashwin Bangera', '+91 98458 10919', 'A+', 'male', 33, true, 'Derebail, Mangaluru', 12.9055, 74.8422, current_date - 98, 5, true, true),
  ('20000000-0000-0000-0000-000000000020', 'Rashmi Suvarna', '+91 98459 11020', 'B+', 'female', 24, true, 'Urwa, Mangaluru', 12.8935, 74.8288, current_date - 140, 3, true, true)
on conflict (user_id) do nothing;
