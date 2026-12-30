require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const { seedPoll } = require("./services/poll");
const { getClientCount } = require("./services/sse");
const pollRoutes = require("./routes/poll");
const eventRoutes = require("./routes/events");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok", connectedClients: getClientCount() }));
app.use("/api/poll", pollRoutes);
app.use("/api/events", eventRoutes);

app.use((req, res) => res.status(404).json({ message: "Route not found." }));
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return res.end();
  res.status(500).json({ message: "Something went wrong on the server." });
});

const PORT = Number(process.env.PORT || 5000);

async function start() {
  try {
    await pool.query("SELECT 1");
    await seedPoll();
    app.listen(PORT, () => console.log(`Live Poll API running at http://localhost:${PORT}`));
  } catch (error) {
    console.error("Could not start API. Check MySQL and .env settings.", error.message);
    process.exit(1);
  }
}

start();
