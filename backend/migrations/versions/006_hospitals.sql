-- MARS EMS: Zimbabwe hospital contacts for escalation routing
CREATE TABLE IF NOT EXISTS hospitals (
    id           VARCHAR(20) PRIMARY KEY,
    name         VARCHAR(255) NOT NULL,
    city         VARCHAR(100) NOT NULL,
    address      TEXT,
    phone        VARCHAR(50),
    emergency_phone VARCHAR(50),
    type         VARCHAR(50) DEFAULT 'general',   -- general | trauma | maternity | private
    lat          FLOAT,
    lng          FLOAT,
    active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_hospitals_city ON hospitals(city);

-- Harare hospitals
INSERT INTO hospitals (id, name, city, address, phone, emergency_phone, type, lat, lng) VALUES
('HOSP001', 'Parirenyatwa Group of Hospitals',    'Harare',   'Mazowe St, Harare',                  '+263242701200',  '+263242701200',  'general',  -17.7882, 31.0426),
('HOSP002', 'Sally Mugabe Hospital (Harare Central)', 'Harare', 'Lobengula Ave, Harare',             '+263242754020',  '+263242754020',  'general',  -17.8305, 31.0472),
('HOSP003', 'Avenues Clinic',                     'Harare',   '1 Baines Ave, Harare',               '+263242251180',  '+263242251180',  'private',  -17.8197, 31.0533),
('HOSP004', 'West End Hospital',                  'Harare',   '15 Birchenough Rd, Harare',          '+263242745671',  '+263242745671',  'private',  -17.8142, 30.9968),
('HOSP005', 'Borrowdale Trauma Centre',           'Harare',   'Borrowdale Rd, Harare',              '+263242882221',  '+263242882221',  'trauma',   -17.7725, 31.0892),
('HOSP006', 'Mater Dei Hospital',                 'Harare',   '55 Adylinn Rd, Marlborough, Harare', '+263242302120',  '+263242302120',  'private',  -17.7922, 30.9971),
('HOSP007', 'MARS Medical Centre',                'Harare',   'MARS EMS Base, Harare',              '+263242000001',  '+263242000001',  'private',  -17.8252, 31.0335),
('HOSP008', 'Greenwood Park Clinic',              'Harare',   'Greenwood Park, Harare',             '+263242885001',  '+263242885001',  'private',  -17.7661, 31.0756),
('HOSP009', 'Westgate Medical Centre',            'Harare',   'Westgate Shopping Centre, Harare',   '+263242303030',  '+263242303030',  'private',  -17.8050, 30.9920),
('HOSP010', 'Trauma Centre Harare',               'Harare',   'Enterprise Rd, Harare',              '+263242861300',  '+263242861300',  'trauma',   -17.7700, 31.0600),
-- Bulawayo hospitals
('HOSP011', 'Mpilo Central Hospital',             'Bulawayo', 'Mpilo Ave, Bulawayo',                '+263292213531',  '+263292213531',  'general',  -20.1697, 28.5830),
('HOSP012', 'United Bulawayo Hospitals',          'Bulawayo', 'Upper East Rd, Bulawayo',            '+263292281710',  '+263292281710',  'general',  -20.1450, 28.5740),
('HOSP013', 'Mater Dei Hospital Bulawayo',        'Bulawayo', 'Josiah Chinamano St, Bulawayo',      '+263292888001',  '+263292888001',  'private',  -20.1549, 28.5874),
-- Mutare
('HOSP014', 'Mutare Provincial Hospital',         'Mutare',   'Fifth Ave, Mutare',                  '+263202064401',  '+263202064401',  'general',  -18.9707, 32.6649),
-- Gweru
('HOSP015', 'Gweru Provincial Hospital',          'Gweru',    'Lobengula Ave, Gweru',               '+263154225282',  '+263154225282',  'general',  -19.4532, 29.8141),
-- Masvingo
('HOSP016', 'Masvingo Provincial Hospital',       'Masvingo', 'Hellet St, Masvingo',                '+263392263501',  '+263392263501',  'general',  -20.0594, 30.8292),
-- Marondera
('HOSP017', 'Marondera Provincial Hospital',      'Marondera','Remba Rd, Marondera',                '+263279824380',  '+263279824380',  'general',  -18.1889, 31.5480),
-- Victoria Falls
('HOSP018', 'Victoria Falls Hospital',            'Victoria Falls', 'Aerodrome Rd, Victoria Falls', '+263213484213',  '+263213484213',  'general',  -17.9242, 25.8527)
ON CONFLICT (id) DO NOTHING;
