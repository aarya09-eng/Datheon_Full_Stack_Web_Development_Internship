const express = require("express");
const { query, validationResult } = require("express-validator");
const pool = require("../config/db");

const router = express.Router();

router.get(
  "/",
  query("date").isISO8601({ strict: true }).withMessage("date must use YYYY-MM-DD"),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: "Invalid date", errors: errors.array() });
      }

      const [rows] = await pool.execute(
        `SELECT s.id, s.slot_date, s.start_time, s.end_time,
          CASE WHEN b.id IS NULL THEN 'AVAILABLE' ELSE 'BOOKED' END AS status
         FROM slots s
         LEFT JOIN bookings b
           ON b.slot_id = s.id AND b.status = 'CONFIRMED'
         WHERE s.slot_date = ?
         ORDER BY s.start_time`,
        [req.query.date]
      );

      res.json({ date: req.query.date, slots: rows });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
