USE disease_pred_chatbot;

/* ==================================================
   OWNER PANEL TABLE + DATA + QUERIES
   Only the inserted owner accounts can log in.
   Replace the sample emails and password hashes below
   with your real two owner accounts.
   ================================================== */

CREATE TABLE IF NOT EXISTS owner_accounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(200) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

ALTER TABLE admins
  ADD COLUMN IF NOT EXISTS region VARCHAR(120) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS is_active TINYINT(1) NOT NULL DEFAULT 1;

ALTER TABLE doctor_accounts
  ADD COLUMN IF NOT EXISTS is_active TINYINT(1) NOT NULL DEFAULT 1;

/*
Generate bcrypt hashes in Node.js:
const bcrypt = require("bcrypt");
bcrypt.hash("your-password", 10).then(console.log);
*/

INSERT INTO owner_accounts (name, email, password, is_active)
VALUES
  ('Selin', 'selin2006@example.com', '$2b$10$VxmG43BCJM1/Lb3F/HGGe.Ruz7frin7GkQCHA34Y7YBpDQjF/RLDS', 1),
  ('Tisha', 'tisha2006@example.com', '$2b$10$HV/IuvYY8cd10Que/224RO48YkSoCTKV.g8XaJTtqo9WO0oc5KmHq', 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  password = VALUES(password),
  is_active = VALUES(is_active);

/* ================================
   Queries used by owner dashboard
   ================================ */

-- 1) Owner login lookup
SET @owner_email = _utf8mb4'selin2006@example.com' COLLATE utf8mb4_0900_ai_ci;
SELECT id, name, email, password, is_active
FROM owner_accounts
WHERE email = @owner_email
LIMIT 1;

-- 2) Admins data
SELECT id, name, email, COALESCE(region, 'Unassigned') AS region, is_active, created_at
FROM admins
ORDER BY created_at DESC;

-- 3) Users data
SELECT id, name, email, region, phone, age, is_active, created_at
FROM users
ORDER BY created_at DESC;

-- 4) Doctors data (with doctor account email)
SELECT
  d.id,
  d.name,
  d.hospital,
  d.specialization,
  d.contact,
  d.region,
  da.is_active,
  d.created_at,
  da.email AS account_email
FROM doctors d
LEFT JOIN doctor_accounts da ON da.doctor_id = d.id
ORDER BY d.created_at DESC;
