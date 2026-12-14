-- SpareSync Seed Data: 5 MIDC & MIHAN Organizations + 20 Industrial Spare Parts + Sample Urgent Requests
-- Safe to run multiple times (uses deterministic UUIDs and ON CONFLICT DO NOTHING).

INSERT INTO public.organizations (id, owner_id, name, role, industrial_zone, lat, lng, phone, is_verified)
VALUES
  ('11111111-1111-4111-8111-111111111101', NULL, 'Vidarbha Precision Gears Pvt Ltd', 'factory', 'Hingna MIDC', 21.1142, 78.9834, '+91 98230 11201', true),
  ('11111111-1111-4111-8111-111111111102', NULL, 'Nagpur Industrial Bearings & Drives', 'dealer', 'Hingna MIDC', 21.1198, 78.9912, '+91 98230 11202', true),
  ('11111111-1111-4111-8111-111111111103', NULL, 'MIHAN Automation & Pneumatics Hub', 'dealer', 'MIHAN SEZ', 21.0564, 79.0375, '+91 98230 11203', true),
  ('11111111-1111-4111-8111-111111111104', NULL, 'Butibori Agro-Packaging Works', 'factory', 'Butibori MIDC', 20.9235, 78.9968, '+91 98230 11204', true),
  ('11111111-1111-4111-8111-111111111105', NULL, 'Apex Spindle & PLC Repair Center', 'repair_shop', 'Butibori MIDC', 20.9310, 79.0085, '+91 98230 11205', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.spare_parts (id, org_id, part_name, part_number, category, aliases, quantity, unit_price)
VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111102', 'SKF Deep Groove Ball Bearing 6205-2RS', 'SKF-6205-2RS1', 'Bearings', ARRAY['6205 bearing', '25x52x15 sealed bearing', '6205-2RS'], 42, 460.00),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111102', 'FAG Cylindrical Roller Bearing NU 208', 'FAG-NU208-E-XL', 'Bearings', ARRAY['NU208', '40x80x18 roller bearing'], 14, 2150.00),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', 'TIMKEN Tapered Roller Bearing 30207', 'TMK-30207', 'Bearings', ARRAY['30207 cone cup', '35mm taper bearing'], 8, 1380.00),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111105', 'NTN Pillow Block Bearing UCP 206', 'NTN-UCP206', 'Bearings', ARRAY['UCP206', '30mm plummer block'], 11, 1120.00),
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111103', 'Omron Inductive Proximity Sensor M12 PNP NO', 'E2B-M12KS04-WP-B1', 'Proximity Sensors', ARRAY['M12 inductive sensor', 'Omron E2B', '24VDC PNP proximity'], 28, 1450.00),
  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111103', 'Sick M18 Flush Inductive Sensor', 'IME18-08BPSZC0S', 'Proximity Sensors', ARRAY['M18 proximity', 'Sick IME18', '8mm sensor'], 16, 2290.00),
  ('22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111105', 'Pepperl+Fuchs Capacitive Sensor M30', 'CJ10-30GM-E2-V1', 'Proximity Sensors', ARRAY['M30 capacitive', 'P+F sensor', 'hopper level sensor'], 5, 3650.00),
  ('22222222-2222-4222-8222-222222222208', '11111111-1111-4111-8111-111111111101', 'Autonics Photoelectric Retro-Reflective Sensor', 'BR200-DDTN', 'Proximity Sensors', ARRAY['conveyor photo sensor', 'Autonics BR200'], 0, 1780.00),
  ('22222222-2222-4222-8222-222222222209', '11111111-1111-4111-8111-111111111102', 'Fenner Classic V-Belt B-52', 'FEN-B52', 'V-Belts', ARRAY['B52 belt', '17x1320 V-belt'], 36, 410.00),
  ('22222222-2222-4222-8222-222222222210', '11111111-1111-4111-8111-111111111102', 'Gates Hi-Power II V-Belt A-44', 'GAT-A44', 'V-Belts', ARRAY['A44 belt', 'A section belt'], 24, 340.00),
  ('22222222-2222-4222-8222-222222222211', '11111111-1111-4111-8111-111111111104', 'Optibelt Wedge Belt SPB 1800', 'OPT-SPB1800', 'V-Belts', ARRAY['SPB1800', 'compressor belt'], 9, 890.00),
  ('22222222-2222-4222-8222-222222222212', '11111111-1111-4111-8111-111111111102', 'ContiTech Timing Belt HTD 8M-960', 'CTI-8M960-30', 'V-Belts', ARRAY['HTD 960 8M', '30mm timing belt'], 7, 1650.00),
  ('22222222-2222-4222-8222-222222222213', '11111111-1111-4111-8111-111111111103', 'SMC 5/2 Way Solenoid Valve 24VDC', 'SY5120-5LZD-01', 'Solenoid Valves', ARRAY['SMC SY5120', '5/2 pneumatic valve', '24V coil valve'], 19, 3100.00),
  ('22222222-2222-4222-8222-222222222214', '11111111-1111-4111-8111-111111111103', 'Festo Manifold Solenoid Valve VUVG-L14', 'FES-VUVG-L14-M52', 'Solenoid Valves', ARRAY['Festo VUVG', '1/4 pneumatic solenoid'], 12, 4250.00),
  ('22222222-2222-4222-8222-222222222215', '11111111-1111-4111-8111-111111111104', 'Janatics 3/2 NC Solenoid Valve 230VAC', 'JAN-DS245053', 'Solenoid Valves', ARRAY['Janatics 3/2', '230V air valve'], 6, 1520.00),
  ('22222222-2222-4222-8222-222222222216', '11111111-1111-4111-8111-111111111105', 'ASCO Brass Steam/Water Solenoid 1/2 BSP', 'ASC-8210G002', 'Solenoid Valves', ARRAY['ASCO 8210', '1/2 inch water solenoid'], 4, 5400.00),
  ('22222222-2222-4222-8222-222222222217', '11111111-1111-4111-8111-111111111103', 'Siemens S7-1200 CPU 1214C DC/DC/DC', '6ES7214-1AG40-0XB0', 'PLC Modules', ARRAY['S7-1200 CPU', '1214C PLC', 'Siemens 214'], 3, 24800.00),
  ('22222222-2222-4222-8222-222222222218', '11111111-1111-4111-8111-111111111103', 'Siemens S7-1200 16DI/16DO Expansion SM 1223', '6ES7223-1BL32-0XB0', 'PLC Modules', ARRAY['SM1223', '16DI 16DO module'], 5, 13400.00),
  ('22222222-2222-4222-8222-222222222219', '11111111-1111-4111-8111-111111111105', 'Delta DVP-14SS2 Compact PLC', 'DVP14SS211R', 'PLC Modules', ARRAY['Delta 14SS2', '8DI 6DO relay PLC'], 7, 6850.00),
  ('22222222-2222-4222-8222-222222222220', '11111111-1111-4111-8111-111111111105', 'Allen-Bradley Micro820 20-Point Controller', '2080-LC20-20QBB', 'PLC Modules', ARRAY['Micro820', 'AB 2080 PLC'], 2, 19200.00)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.urgent_requests (id, requester_org_id, part_query, category, qty_needed, is_line_down, status)
VALUES
  ('33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111101', 'SMC SY5120 5/2 Solenoid Valve 24VDC', 'Solenoid Valves', 2, true, 'open'),
  ('33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111104', 'SKF 6205-2RS Sealed Bearing', 'Bearings', 6, false, 'open')
ON CONFLICT (id) DO NOTHING;
