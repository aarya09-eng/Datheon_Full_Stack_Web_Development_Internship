const express = require("express");
const { getResults } = require("../services/poll");
const { addClient, sendEvent } = require("../services/sse");

const router = express.Router();
const POLL_ID = 1;

router.get("/", async (req, res, next) => {
  try {
    res.set({
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no"
    });
    res.flushHeaders?.();
    res.write("retry: 3000\n\n");

    addClient(res);

    // Send a fresh snapshot on every connection/reconnection.
    const results = await getResults(POLL_ID);
    if (results) sendEvent(res, "results", results, Date.now());

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) res.write(": keep-alive\n\n");
    }, 20000);

    req.on("close", () => clearInterval(heartbeat));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
