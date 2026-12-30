const express = require("express");
const { body, param, validationResult } = require("express-validator");
const pool = require("../config/db");
const createReference = require("../utils/reference");

const router = express.Router();

function validationErrors(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ message: "Please check the submitted details.", errors: errors.array() });
    return true;
  }
  return false;
}

router.post(
  "/",
  body("slotId").isInt({ min: 1 }).toInt(),
  body("name").trim().isLength({ min: 2, max: 100 }).withMessage("Name must be 2 to 100 characters."),
  body("email").trim().isEmail().normalizeEmail().withMessage("Enter a valid email."),
  body("phone").trim().matches(/^[0-9+\-\s()]{7,20}$/).withMessage("Enter a valid phone number."),
  async (req, res, next) => {
    const connection = await pool.getConnection();
    try {
      if (validationErrors(req, res)) return;

      const { slotId, name, email, phone } = req.body;
      await connection.beginTransaction();

      // Lock the slot row so competing requests serialize around this slot.
      const [slots] = await connection.execute(
        "SELECT id FROM slots WHERE id = ? FOR UPDATE",
        [slotId]
      );

      if (!slots.length) {
        await connection.rollback();
        return res.status(404).json({ message: "Appointment slot not found." });
      }

      const [existing] = await connection.execute(
        "SELECT id FROM bookings WHERE slot_id = ? AND status = 'CONFIRMED' LIMIT 1",
        [slotId]
      );

      if (existing.length) {
        await connection.rollback();
        return res.status(409).json({ message: "Sorry, this slot has just been booked. Please choose another time." });
      }

      // Reuse a user by email, otherwise create one.
      await connection.execute(
        `INSERT INTO users (name, email, phone) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), phone = VALUES(phone)`,
        [name, email, phone]
      );
      const [users] = await connection.execute("SELECT id FROM users WHERE email = ?", [email]);
      const userId = users[0].id;
      const reference = createReference();

      await connection.execute(
        "INSERT INTO bookings (reference_code, user_id, slot_id) VALUES (?, ?, ?)",
        [reference, userId, slotId]
      );

      await connection.commit();

      res.status(201).json({
        message: "Appointment booked successfully.",
        booking: { reference, name, email, phone, slotId, status: "CONFIRMED" }
      });
    } catch (error) {
      await connection.rollback();

      // The unique index is the final guard against concurrent double bookings.
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "This appointment slot is no longer available." });
      }
      next(error);
    } finally {
      connection.release();
    }
  }
);

router.get(
  "/:reference",
  param("reference").isLength({ min: 12, max: 12 }).isAlphanumeric(),
  async (req, res, next) => {
    try {
      if (validationErrors(req, res)) return;
      const [rows] = await pool.execute(
        `SELECT b.reference_code AS reference, b.status, b.created_at, b.cancelled_at,
                u.name, u.email, u.phone, s.slot_date, s.start_time, s.end_time
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         JOIN slots s ON s.id = b.slot_id
         WHERE b.reference_code = ?`,
        [req.params.reference.toUpperCase()]
      );
      if (!rows.length) return res.status(404).json({ message: "Booking not found." });
      res.json({ booking: rows[0] });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/:reference",
  param("reference").isLength({ min: 12, max: 12 }).isAlphanumeric(),
  async (req, res, next) => {
    const connection = await pool.getConnection();
    try {
      if (validationErrors(req, res)) return;
      await connection.beginTransaction();

      const [rows] = await connection.execute(
        "SELECT id, status FROM bookings WHERE reference_code = ? FOR UPDATE",
        [req.params.reference.toUpperCase()]
      );

      if (!rows.length) {
        await connection.rollback();
        return res.status(404).json({ message: "Booking not found." });
      }
      if (rows[0].status === "CANCELLED") {
        await connection.rollback();
        return res.status(409).json({ message: "This booking is already cancelled." });
      }

      await connection.execute(
        "UPDATE bookings SET status = 'CANCELLED', cancelled_at = CURRENT_TIMESTAMP WHERE id = ?",
        [rows[0].id]
      );
      await connection.commit();
      res.json({ message: "Booking cancelled successfully." });
    } catch (error) {
      await connection.rollback();
      next(error);
    } finally {
      connection.release();
    }
  }
);

module.exports = router;
