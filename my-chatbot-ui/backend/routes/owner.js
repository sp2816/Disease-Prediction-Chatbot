const express = require("express");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const db = require("../db");

const router = express.Router();

const OWNER_TOKEN_SECRET = process.env.OWNER_PANEL_SECRET || "owner-panel-dev-secret";

function signOwnerToken(ownerEmail) {
  const payload = Buffer.from(
    JSON.stringify({ email: ownerEmail, ts: Date.now() }),
    "utf8"
  ).toString("base64url");

  const signature = crypto
    .createHmac("sha256", OWNER_TOKEN_SECRET)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

function decodeAndVerifyOwnerToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return null;
  }

  const [payload, signature] = token.split(".");
  const expected = crypto
    .createHmac("sha256", OWNER_TOKEN_SECRET)
    .update(payload)
    .digest("base64url");

  if (signature !== expected) {
    return null;
  }

  try {
    const json = Buffer.from(payload, "base64url").toString("utf8");
    const parsed = JSON.parse(json);
    return parsed?.email ? parsed : null;
  } catch (error) {
    return null;
  }
}

function ownerAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : "";

  const decoded = decodeAndVerifyOwnerToken(token);
  if (!decoded?.email) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  db.query(
    "SELECT id, name, email FROM owner_accounts WHERE email = ? AND is_active = 1 LIMIT 1",
    [decoded.email],
    (err, rows) => {
      if (err) {
        console.error("Owner auth DB error:", err);
        return res.status(500).json({ success: false, message: "Database error" });
      }

      if (!rows.length) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      req.owner = rows[0];
      next();
    }
  );
}

function parseActiveStatus(value) {
  if (value === true || value === 1 || value === "1" || value === "true") {
    return 1;
  }

  if (value === false || value === 0 || value === "0" || value === "false") {
    return 0;
  }

  return null;
}

router.post("/login", (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!email || !password) {
    return res.json({ success: false, message: "Email and password are required" });
  }

  db.query(
    "SELECT id, name, email, password, is_active FROM owner_accounts WHERE email = ? LIMIT 1",
    [email],
    async (err, rows) => {
      if (err) {
        console.error("Owner login error:", err);
        return res.json({ success: false, message: "Database error" });
      }

      if (!rows.length) {
        return res.json({ success: false, message: "Owner not found" });
      }

      if (!rows[0].is_active) {
        return res.json({ success: false, message: "Owner account is inactive" });
      }

      const isValidPassword = await bcrypt.compare(password, rows[0].password);
      if (!isValidPassword) {
        return res.json({ success: false, message: "Wrong password" });
      }

      const token = signOwnerToken(rows[0].email);

      return res.json({
        success: true,
        owner: {
          id: rows[0].id,
          name: rows[0].name,
          email: rows[0].email,
        },
        token,
      });
    }
  );
});

router.get("/overview", ownerAuth, (req, res) => {
  const adminsQuery = `
    SELECT id, name, email, COALESCE(region, 'Unassigned') AS region, is_active, created_at
    FROM admins
    ORDER BY created_at DESC
  `;

  const usersQuery = `
    SELECT id, name, email, region, phone, age, is_active, created_at
    FROM users
    ORDER BY created_at DESC
  `;

  const doctorsQuery = `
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
    ORDER BY d.created_at DESC
  `;

  db.query(adminsQuery, (adminsErr, admins) => {
    if (adminsErr) {
      console.error("Owner overview admins error:", adminsErr);
      return res.json({ success: false, message: "Database error" });
    }

    db.query(usersQuery, (usersErr, users) => {
      if (usersErr) {
        console.error("Owner overview users error:", usersErr);
        return res.json({ success: false, message: "Database error" });
      }

      db.query(doctorsQuery, (doctorsErr, doctors) => {
        if (doctorsErr) {
          console.error("Owner overview doctors error:", doctorsErr);
          return res.json({ success: false, message: "Database error" });
        }

        return res.json({
          success: true,
          owner: req.owner,
          counts: {
            admins: admins.length,
            users: users.length,
            doctors: doctors.length,
          },
          admins,
          users,
          doctors,
        });
      });
    });
  });
});

router.patch("/users/:email/status", ownerAuth, (req, res) => {
  const email = String(req.params.email || "").trim().toLowerCase();
  const isActive = parseActiveStatus(req.body?.is_active);

  if (!email || isActive === null) {
    return res.json({ success: false, message: "Valid email and is_active are required" });
  }

  db.query(
    "UPDATE users SET is_active = ? WHERE email = ?",
    [isActive, email],
    (err, result) => {
      if (err) {
        console.error("Owner users status update error:", err);
        return res.json({ success: false, message: "Database error" });
      }

      if (result.affectedRows === 0) {
        return res.json({ success: false, message: "User not found" });
      }

      return res.json({ success: true, message: "User status updated", is_active: isActive });
    }
  );
});

router.patch("/admins/:email/status", ownerAuth, (req, res) => {
  const email = String(req.params.email || "").trim().toLowerCase();
  const isActive = parseActiveStatus(req.body?.is_active);

  if (!email || isActive === null) {
    return res.json({ success: false, message: "Valid email and is_active are required" });
  }

  db.query(
    "UPDATE admins SET is_active = ? WHERE email = ?",
    [isActive, email],
    (err, result) => {
      if (err) {
        console.error("Owner admins status update error:", err);
        return res.json({ success: false, message: "Database error" });
      }

      if (result.affectedRows === 0) {
        return res.json({ success: false, message: "Admin not found" });
      }

      return res.json({ success: true, message: "Admin status updated", is_active: isActive });
    }
  );
});

router.patch("/doctors/:id/status", ownerAuth, (req, res) => {
  const doctorId = Number(req.params.id);
  const isActive = parseActiveStatus(req.body?.is_active);

  if (!Number.isInteger(doctorId) || doctorId <= 0 || isActive === null) {
    return res.json({ success: false, message: "Valid doctor id and is_active are required" });
  }

  db.query(
    "UPDATE doctor_accounts SET is_active = ? WHERE doctor_id = ?",
    [isActive, doctorId],
    (err, result) => {
      if (err) {
        console.error("Owner doctors status update error:", err);
        return res.json({ success: false, message: "Database error" });
      }

      if (result.affectedRows === 0) {
        return res.json({ success: false, message: "Doctor account not found" });
      }

      return res.json({ success: true, message: "Doctor status updated", is_active: isActive });
    }
  );
});

module.exports = router;
