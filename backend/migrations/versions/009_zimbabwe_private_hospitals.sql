-- migrations/versions/009_zimbabwe_private_hospitals.sql
-- Description: Add province column to hospitals + insert full directory of
--              84 Zimbabwe private hospitals (medpages.info source)
-- Date: 2026-03-04

BEGIN;

-- Add province column for region-based filtering
ALTER TABLE hospitals
    ADD COLUMN IF NOT EXISTS province VARCHAR(100);

-- Update existing hospitals with their provinces
UPDATE hospitals SET province = 'Harare'               WHERE id IN ('HOSP001','HOSP002','HOSP003','HOSP004','HOSP005','HOSP006','HOSP007','HOSP008','HOSP009','HOSP010');
UPDATE hospitals SET province = 'Bulawayo'             WHERE id IN ('HOSP011','HOSP012','HOSP013');
UPDATE hospitals SET province = 'Manicaland'           WHERE id = 'HOSP014';
UPDATE hospitals SET province = 'Midlands'             WHERE id = 'HOSP015';
UPDATE hospitals SET province = 'Masvingo'             WHERE id = 'HOSP016';
UPDATE hospitals SET province = 'Mashonaland East'     WHERE id = 'HOSP017';
UPDATE hospitals SET province = 'Matabeleland North'   WHERE id = 'HOSP018';

CREATE INDEX IF NOT EXISTS idx_hospitals_province ON hospitals(province);

-- ─── BULAWAYO (9) ─────────────────────────────────────────────────────────────
INSERT INTO hospitals (id, name, city, address, phone, emergency_phone, type, province, lat, lng) VALUES
('HOSP019', 'Bulawayo Cancer Clinic',
    'Bulawayo', 'Suite 101 Haylet House, Cnr Josiah Tongogara Road & 9th Avenue, Bulawayo',
    '+263292261674', '+263292261674', 'private', 'Bulawayo', -20.1492, 28.5837),
('HOSP020', 'Bulawayo Casualty Centre',
    'Bulawayo', '29A First Avenue & Jason Moyo Street, Bulawayo',
    '+263292882632', '+263292882632', 'private', 'Bulawayo', -20.1479, 28.5901),
('HOSP021', 'Bulawayo Haemodialysis Centre',
    'Bulawayo', 'Cnr Fourth Avenue & Josiah Tongogara Road, Bulawayo',
    '+263292262884', '+263292262884', 'private', 'Bulawayo', -20.1510, 28.5863),
('HOSP022', 'Corporate 24 - Bulawayo',
    'Bulawayo', 'Parham House, 89 Josiah Tongogara Road, Bulawayo',
    '+263292882314', '+263292882314', 'private', 'Bulawayo', -20.1501, 28.5856),
('HOSP023', 'Luveve Private Clinic',
    'Bulawayo', '9826 Luveve Road, Bulawayo',
    NULL, NULL, 'private', 'Bulawayo', -20.1842, 28.5471),
('HOSP024', 'Marondera Polyclinic',
    'Bulawayo', '44011 Luveve Road, Mzilikazi, Bulawayo',
    '+263292209274', '+263292209274', 'private', 'Bulawayo', -20.1780, 28.5513),
('HOSP025', 'Mater Dei Hospital Bulawayo',
    'Bulawayo', 'Burns Drive, Malindela, Bulawayo',
    '+263292240000', '+263292240000', 'private', 'Bulawayo', -20.1655, 28.6132),
('HOSP026', 'Richard Morris Hospital',
    'Bulawayo', 'Woodlands, Bulawayo Drive, Bulawayo',
    '+263292230750', '+263292230750', 'private', 'Bulawayo', -20.1598, 28.6082),
('HOSP027', 'Royal Women''s Clinic',
    'Bulawayo', '52A Cecil Avenue, Hillside, Bulawayo',
    '+263292245123', '+263292245123', 'maternity', 'Bulawayo', -20.1671, 28.6041)

ON CONFLICT (id) DO NOTHING;

-- ─── HARARE (34) ──────────────────────────────────────────────────────────────
INSERT INTO hospitals (id, name, city, address, phone, emergency_phone, type, province, lat, lng) VALUES
('HOSP028', 'Alliance Care Partners',
    'Harare', '1074 Sixth Avenue & Masotsha Ndhlovu Way, Harare',
    '+263242661582', '+263242661582', 'private', 'Harare', -17.8298, 31.0512),
('HOSP029', 'Arcadia Medical Centre',
    'Harare', '2a Bardia Road, Harare',
    '+263242781857', '+263242781857', 'private', 'Harare', -17.8241, 31.0489),
('HOSP030', 'Baines Avenue Clinic',
    'Harare', '66 Baines Avenue, Harare',
    '+263242705011', '+263242705011', 'private', 'Harare', -17.8193, 31.0551),
('HOSP031', 'Baines Intercare Clinic',
    'Harare', '15 Baines Avenue, Harare',
    '+263242796331', '+263242796331', 'private', 'Harare', -17.8195, 31.0524),
('HOSP032', 'Blue Waters Private Hospital',
    'Harare', '22417 Kuwadzana Extension Road, Harare',
    NULL, NULL, 'private', 'Harare', -17.8012, 30.9782),
('HOSP033', 'CBD 24 Hour Medical Clinic',
    'Harare', '69 Central Avenue, Harare',
    '+263242797261', '+263242797261', 'private', 'Harare', -17.8264, 31.0479),
('HOSP034', 'CBD 24hr Medical Centre',
    'Harare', '158 Samora Machel Avenue, Harare',
    '+263242797261', '+263242797261', 'private', 'Harare', -17.8282, 31.0441),
('HOSP035', 'Corporate 24 Medical Centre',
    'Harare', '6 Bath Road, Harare',
    '+263242250538', '+263242250538', 'private', 'Harare', -17.8179, 31.0467),
('HOSP036', 'East End Medical Centre',
    'Harare', 'Cnr 5th Street & George Silundika Avenue, Harare',
    NULL, NULL, 'private', 'Harare', -17.8312, 31.0553),
('HOSP037', 'Gonda Medical Clinic',
    'Harare', '140a Lapf House, 155 Chinhoyi Street, Harare',
    '+263242758460', '+263242758460', 'private', 'Harare', -17.8270, 31.0428),
('HOSP038', 'Health Point Hospital',
    'Harare', '15 Lanark Road, Harare',
    '+263867717476', '+263867717476', 'private', 'Harare', -17.8136, 31.0612),
('HOSP039', 'Healthpoint Upp Medical',
    'Harare', '15 Lanark Road, Harare',
    '+263867717476', '+263867717476', 'private', 'Harare', -17.8136, 31.0612),
('HOSP040', 'KMD Medical Centre',
    'Harare', '604 Beema Road, Harare',
    NULL, NULL, 'private', 'Harare', -17.8220, 31.0495),
('HOSP041', 'Michael Gelfand Clinic ER24',
    'Harare', '53 Josiah Chinamano Avenue, Harare',
    '+263242762937', '+263242762937', 'private', 'Harare', -17.8208, 31.0560),
('HOSP042', 'PSMI Parkview Hospital Renal',
    'Harare', '1st Floor, 56 Baines Avenue, Harare',
    '+263242701450', '+263242701450', 'private', 'Harare', -17.8194, 31.0543),
('HOSP043', 'Sante 24hr Medical Centre',
    'Harare', 'Shop 5 Southerton Shopping Centre, Johns Way, Harare',
    '+263867700887', '+263867700887', 'private', 'Harare', -17.8521, 31.0312),
('HOSP044', 'Southlea Hospital',
    'Harare', '123 Southlea Park, Harare',
    NULL, NULL, 'private', 'Harare', -17.8603, 31.0187),
('HOSP045', 'Sunningdale 2 Medical Centre Maternity',
    'Harare', '15749, 10th Street, Harare',
    NULL, NULL, 'maternity', 'Harare', -17.8098, 31.0271),
('HOSP046', 'The Avenues Clinic',
    'Harare', 'Cnr Baines Avenue & Mazowe Street, Harare',
    '+263867700617', '+263867700617', 'private', 'Harare', -17.8191, 31.0537),
('HOSP047', 'The Michael Gelfand Clinic',
    'Harare', '53 Josiah Chinamano Avenue, Harare',
    '+263242708844', '+263242708844', 'private', 'Harare', -17.8208, 31.0560),
('HOSP048', 'West End Hospital',
    'Harare', '14 Baines Avenue, Harare',
    '+263242251730', '+263242251730', 'private', 'Harare', -17.8193, 31.0528),
('HOSP049', 'Glenview Medical 24hr ER',
    'Harare', 'Stand 9515 Tichagarika Shopping Centre, 14th Avenue, Harare',
    '+263242690590', '+263242690590', 'private', 'Harare', -17.8748, 30.9961),
('HOSP050', 'Garden City Clinic',
    'Harare', '70th Street, Highfield, Harare',
    '+263242664041', '+263242664041', 'private', 'Harare', -17.8612, 31.0149),
('HOSP051', 'Highview Private Clinic & Maternity',
    'Harare', '729-730 Old Canaan Street, Highfield, Harare',
    '+263242668512', '+263242668512', 'maternity', 'Harare', -17.8631, 31.0168),
('HOSP052', 'Mediwise Medical Care',
    'Harare', '20 Aintree, Highlands, Harare',
    '+263242788422', '+263242788422', 'private', 'Harare', -17.8062, 31.0741),
('HOSP053', 'Mabelreign 24hr Medical Centre & Maternity',
    'Harare', 'Mabelreign Shopping Centre, 1 First Avenue, Harare',
    '+263242310087', '+263242310087', 'maternity', 'Harare', -17.8041, 31.0178),
('HOSP054', 'Pacific 24hr Hospital',
    'Harare', 'Stand 11592 Kamunhu Shopping Centre, Tafara Way, Mabvuku, Harare',
    NULL, NULL, 'private', 'Harare', -17.8382, 31.1342),
('HOSP055', 'Cimas Healthcare Clinic - Rowland Square',
    'Harare', 'Rowland Square, 13 Coxwell, Milton Park, Harare',
    '+263242797166', '+263242797166', 'private', 'Harare', -17.8101, 31.0481),
('HOSP056', 'Mary-Ann Oncology Centre',
    'Harare', '11 Bates Avenue, Milton Park, Harare',
    '+263242253190', '+263242253190', 'private', 'Harare', -17.8113, 31.0462),
('HOSP057', 'Milton Park Medical Centre',
    'Harare', '2 Harvey Brown Avenue, Milton Park, Harare',
    '+263867718852', '+263867718852', 'private', 'Harare', -17.8119, 31.0453),
('HOSP058', 'Mediclinic Arundel',
    'Harare', '32 Norfolk Road, Mount Pleasant, Harare',
    NULL, NULL, 'private', 'Harare', -17.7910, 31.0841),
('HOSP059', 'New Marlborough Private Hospital',
    'Harare', '1751 Mtoko Road, New Marlborough, Harare',
    '+263242335113', '+263242335113', 'private', 'Harare', -17.7621, 31.1289),
('HOSP060', 'Mbuya Dorcas Hospital',
    'Harare', '3631 Masotsha Ndhlovu Way, Waterfalls, Harare',
    '+263867700806', '+263867700806', 'private', 'Harare', -17.8782, 31.0122),
('HOSP061', 'Chitungwiza Citimed Hospital',
    'Harare', 'Stand 14656 Section 4, Hadzinanhanga Road, Zengeza, Harare',
    '+263867700496', '+263867700496', 'private', 'Harare', -18.0012, 31.0741)

ON CONFLICT (id) DO NOTHING;

-- ─── MANICALAND (9) ───────────────────────────────────────────────────────────
INSERT INTO hospitals (id, name, city, address, phone, emergency_phone, type, province, lat, lng) VALUES
('HOSP062', 'B. Braun Mutare Dialysis Unit',
    'Mutare', '123-5 Herbert Chitepo Street, Mutare',
    '+263864425107', '+263864425107', 'private', 'Manicaland', -18.9731, 32.6612),
('HOSP063', 'Eland Hospital',
    'Mutare', '91 Third Street, Mutare',
    '+263202067557', '+263202067557', 'private', 'Manicaland', -18.9718, 32.6658),
('HOSP064', 'Makuma Medical Centre',
    'Rusape', '44 Chingaira Street, Rusape',
    '+263252052724', '+263252052724', 'private', 'Manicaland', -18.5342, 32.1289),
('HOSP065', 'Manicaland Medical & Maternity Centre',
    'Mutare', '1st Floor Sasol Building, 123 Herbert Chitepo Street, Mutare',
    '+263202022140', '+263202022140', 'maternity', 'Manicaland', -18.9731, 32.6612),
('HOSP066', 'Murambi Garden Clinic Trust',
    'Mutare', '16 Murambi Drive, Mutare',
    '+263202064635', '+263202064635', 'private', 'Manicaland', -18.9652, 32.6721),
('HOSP067', 'Mutare Haemodialysis Centre',
    'Mutare', '95 Third Street, Mutare',
    '+263202061834', '+263202061834', 'private', 'Manicaland', -18.9721, 32.6651),
('HOSP068', 'Rusape 24hr Medical Centre',
    'Rusape', '62 Chimoio Avenue, Rusape',
    '+263252051246', '+263252051246', 'private', 'Manicaland', -18.5358, 32.1302),
('HOSP069', 'Seventh Avenue Medical Centre (SAMET)',
    'Mutare', '124 Herbert Chitepo Street, Mutare',
    '+263202061006', '+263202061006', 'private', 'Manicaland', -18.9729, 32.6615),
('HOSP070', 'Yeovil Medical Centre',
    'Mutare', '22 Dobson Place, Mutare',
    '+263202061137', '+263202061137', 'private', 'Manicaland', -18.9662, 32.6689)

ON CONFLICT (id) DO NOTHING;

-- ─── MASHONALAND CENTRAL (6) ──────────────────────────────────────────────────
INSERT INTO hospitals (id, name, city, address, phone, emergency_phone, type, province, lat, lng) VALUES
('HOSP071', 'Bindura Medi-Clinic',
    'Bindura', 'Stand 76, Cnr Second & Main Street, Bindura',
    '+263662106155', '+263662106155', 'private', 'Mashonaland Central', -17.3012, 31.3321),
('HOSP072', 'Howard Hospital',
    'Bindura', 'Undisclosed, Bindura',
    '+263713909054', '+263713909054', 'private', 'Mashonaland Central', -17.2971, 31.3289),
('HOSP073', 'Mvurwi Medical Centre',
    'Mvurwi', '1067 Handsworth Drive, Mvurwi',
    NULL, NULL, 'private', 'Mashonaland Central', -17.0412, 30.8521),
('HOSP074', 'Ponai Medical Centre',
    'Bindura', '853 Yorkshire Avenue, Bindura',
    NULL, NULL, 'private', 'Mashonaland Central', -17.3041, 31.3298),
('HOSP075', 'PSMI - Shashi Private Hospital',
    'Bindura', '169 Church Road, Bindura',
    NULL, NULL, 'private', 'Mashonaland Central', -17.3021, 31.3312),
('HOSP076', 'Sterling Private Hospital',
    'Mvurwi', 'Cnr Chatham & Malvern Road, Mvurwi',
    NULL, NULL, 'private', 'Mashonaland Central', -17.0398, 30.8509)

ON CONFLICT (id) DO NOTHING;

-- ─── MASHONALAND EAST (2) ─────────────────────────────────────────────────────
INSERT INTO hospitals (id, name, city, address, phone, emergency_phone, type, province, lat, lng) VALUES
('HOSP077', 'Borradaile Hospital',
    'Marondera', '453 Saint James Denham Street, Marondera',
    '+263652324949', '+263652324949', 'private', 'Mashonaland East', -18.1901, 31.5491),
('HOSP078', 'Fortress Hospital',
    'Ruwa', '9653 Chipukutu Township, Ruwa',
    '+263864411141', '+263864411141', 'private', 'Mashonaland East', -17.8882, 31.2441)

ON CONFLICT (id) DO NOTHING;

-- ─── MASHONALAND WEST (8) ─────────────────────────────────────────────────────
INSERT INTO hospitals (id, name, city, address, phone, emergency_phone, type, province, lat, lng) VALUES
('HOSP079', 'Chegutu Nursing Home',
    'Chegutu', '6 Wise Drive, Chegutu',
    NULL, NULL, 'private', 'Mashonaland West', -18.1421, 30.1448),
('HOSP080', 'Chinhoyi Hospital Private Ward',
    'Chinhoyi', '1 Shandore Road, Chinhoyi',
    '+263672122354', '+263672122354', 'private', 'Mashonaland West', -17.3612, 30.1991),
('HOSP081', 'Chitambo Surgery & Maternity Unit',
    'Chinhoyi', 'Stand 261A, Commercial Street, Chinhoyi',
    '+263672122300', '+263672122300', 'maternity', 'Mashonaland West', -17.3598, 30.2012),
('HOSP082', 'Eiffel Flats Hospital',
    'Kadoma', '36 Herbert Chitepo Street, Kadoma',
    '+263682123836', '+263682123836', 'private', 'Mashonaland West', -18.3341, 29.9102),
('HOSP083', 'Makonde Christian Hospital',
    'Mhangura', 'Stand 235a, 1st Avenue, Mhangura',
    '+263605839', NULL, 'private', 'Mashonaland West', -16.9871, 30.1412),
('HOSP084', 'Queen Mary Private Hospital',
    'Kadoma', '27 Mashonganyika Avenue, Kadoma',
    '+263682123672', '+263682123672', 'private', 'Mashonaland West', -18.3318, 29.9078),
('HOSP085', 'Rutwill Medical Services',
    'Norton', '1393 Nhowe, Norton',
    '+263242010688', '+263242010688', 'private', 'Mashonaland West', -17.8812, 30.7021),
('HOSP086', 'Shalom Private Hospital',
    'Kadoma', '7 Campion Street, Kadoma',
    '+263682123463', '+263682123463', 'private', 'Mashonaland West', -18.3351, 29.9091)

ON CONFLICT (id) DO NOTHING;

-- ─── MASVINGO (4) ─────────────────────────────────────────────────────────────
INSERT INTO hospitals (id, name, city, address, phone, emergency_phone, type, province, lat, lng) VALUES
('HOSP087', 'Collin Saunders Hospital',
    'Triangle', 'Hospital Road, Triangle',
    '+263312336253', '+263312336253', 'private', 'Masvingo', -21.0341, 31.4712),
('HOSP088', 'Gutu Mission Hospital',
    'Gutu', 'Gutu, Masvingo Province',
    NULL, NULL, 'private', 'Masvingo', -20.6821, 31.1492),
('HOSP089', 'Makurira Memorial Clinic',
    'Masvingo', '7 Simon Mazorodze Avenue, Masvingo',
    '+263392263460', '+263392263460', 'private', 'Masvingo', -20.0621, 30.8318),
('HOSP090', 'Masvingo Royal Women''s Clinic',
    'Masvingo', '54 Robertson Street, Masvingo',
    '+263392261053', '+263392261053', 'maternity', 'Masvingo', -20.0598, 30.8298)

ON CONFLICT (id) DO NOTHING;

-- ─── MATABELELAND NORTH (3) ───────────────────────────────────────────────────
INSERT INTO hospitals (id, name, city, address, phone, emergency_phone, type, province, lat, lng) VALUES
('HOSP091', 'Hwange Colliery Hospital',
    'Hwange', 'Cnr Stadium Road & Coronation Drive, Hwange',
    '+263812822271', '+263812822271', 'private', 'Matabeleland North', -18.3621, 26.5012),
('HOSP092', 'Hwange Medical Centre',
    'Hwange', '685 Mukwa Drive, Hwange',
    '+263812830669', '+263812830669', 'private', 'Matabeleland North', -18.3641, 26.4991),
('HOSP093', 'Nectacare Chinotimba 24hr Emergency Medical Centre',
    'Victoria Falls', 'Chinotimba Township, 5020 Madonkini Road, Victoria Falls',
    '+263832843144', '+263832843144', 'private', 'Matabeleland North', -17.9321, 25.8412)

ON CONFLICT (id) DO NOTHING;

-- ─── MATABELELAND SOUTH (1) ───────────────────────────────────────────────────
INSERT INTO hospitals (id, name, city, address, phone, emergency_phone, type, province, lat, lng) VALUES
('HOSP094', 'Gwanda Provincial Hospital - Private Ward',
    'Gwanda', '3 King Street, Gwanda',
    '+263284222240', '+263284222240', 'private', 'Matabeleland South', -20.9321, 29.0089)

ON CONFLICT (id) DO NOTHING;

-- ─── MIDLANDS (8) ─────────────────────────────────────────────────────────────
INSERT INTO hospitals (id, name, city, address, phone, emergency_phone, type, province, lat, lng) VALUES
('HOSP095', 'B. Braun Dialysis Centre',
    'Gweru', 'Stand 8766 Gymkhana Grounds, Josiah Tongogara Street, Gweru',
    '+263542226683', '+263542226683', 'private', 'Midlands', -19.4541, 29.8152),
('HOSP096', 'Bethel Private Clinic',
    'Gweru', '73 Sixth Street, Gweru',
    '+263542231628', '+263542231628', 'private', 'Midlands', -19.4521, 29.8141),
('HOSP097', 'Claybank Private Hospital',
    'Gweru', 'Stand 792 Windsor Park, Claybank Road, Gweru',
    '+263867700820', '+263867700820', 'private', 'Midlands', -19.4498, 29.8089),
('HOSP098', 'Gweru Provincial Hospital - Private Ward',
    'Gweru', 'Shurugwi Road, Gweru',
    '+263546772521', '+263546772521', 'private', 'Midlands', -19.4562, 29.8201),
('HOSP099', 'Nectacare Private Hospital - Zvishavane',
    'Zvishavane', '94 Bhuchwa Road, Zvishavane',
    '+263867720120', '+263867720120', 'private', 'Midlands', -20.3312, 30.0421),
('HOSP100', 'The Midlands Private Hospital',
    'Gweru', 'Stand 8766 Gymkhana Grounds, Josiah Tongogara Road, Gweru',
    '+263542228706', '+263542228706', 'private', 'Midlands', -19.4541, 29.8152),
('HOSP101', 'Topline Polyclinic',
    'Ngezi', 'Stand 639 Turf Village Ngezi, Zvishavane',
    '+263420085640', NULL, 'private', 'Midlands', -20.1512, 29.8721),
('HOSP102', 'Topomasi Clinic',
    'Kwekwe', '16 Park Street, Kwekwe',
    '+263552521717', '+263552521717', 'private', 'Midlands', -18.9281, 29.8141)

ON CONFLICT (id) DO NOTHING;

-- Add province to HospitalOut — expose via API
-- (API already returns all columns; province is now queryable via ?province=Harare)

COMMIT;
