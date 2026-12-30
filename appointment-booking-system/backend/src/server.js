require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const seedSlots = require("./services/slotSeeder");
const slotRoutes = require("./routes/slots");
const bookingRoutes = require("./routes/bookings");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok", message: "Appointment API is running." }));
app.use("/api/slots", slotRoutes);
app.use("/api/bookings", bookingRoutes);

app.use((req, res) => res.status(404).json({ message: "Route not found." }));
app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ message: "Something went wrong on the server." });
});

const PORT = Number(process.env.PORT || 5000);

async function start() {
  try {
    await pool.query("SELECT 1");
    await seedSlots();
    app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
  } catch (error) {
    console.error("Could not start API. Check MySQL and your .env settings.", error.message);
    process.exit(1);
  }
}

start();
