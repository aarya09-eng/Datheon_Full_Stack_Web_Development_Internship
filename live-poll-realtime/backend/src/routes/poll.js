const express = require("express");
const { body, validationResult } = require("express-validator");
const pool = require("../config/db");
const { getResults } = require("../services/poll");
const { broadcastResults } = require("../services/sse");

const router = express.Router();
const POLL_ID = 1;

router.get("/", async (req, res, next) => {
  try {
    const results = await getResults(POLL_ID);
    if (!results) return res.status(404).json({ message: "No active poll found." });
    res.json(results);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/vote",
  body("optionId").isInt({ min: 1 }).toInt(),
  body("voterToken").isString().matches(/^[a-f0-9]{64}$/i),
  async (req, res, next) => {
    const connection = await pool.getConnection();
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: "Invalid vote details.", errors: errors.array() });
      }

      const { optionId, voterToken } = req.body;
      await connection.beginTransaction();

      const [options] = await connection.execute(
        "SELECT id FROM poll_options WHERE id = ? AND poll_id = ?",
        [optionId, POLL_ID]
      );
      if (!options.length) {
        await connection.rollback();
        return res.status(400).json({ message: "Please select a valid poll option." });
      }

      await connection.execute(
        "INSERT INTO votes (poll_id, option_id, voter_token) VALUES (?, ?, ?)",
        [POLL_ID, optionId, voterToken.toLowerCase()]
      );

      await connection.commit();
      const results = await getResults(POLL_ID);
      broadcastResults(results);
      res.status(201).json({ message: "Your vote has been counted.", results });
    } catch (error) {
      await connection.rollback();
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "This browser has already voted in this poll." });
      }
      next(error);
    } finally {
      connection.release();
    }
  }
);

module.exports = router;
