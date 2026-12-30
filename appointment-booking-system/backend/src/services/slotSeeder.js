const pool = require("../config/db");

async function seedSlots() {
  const today = new Date();
  const rows = [];

  // Add slots for the next 14 days, Monday through Saturday.
  for (let offset = 0; offset < 14; offset++) {
    const day = new Date(today);
    day.setDate(today.getDate() + offset);
    if (day.getDay() === 0) continue;

    const date = [
      day.getFullYear(),
      String(day.getMonth() + 1).padStart(2, "0"),
      String(day.getDate()).padStart(2, "0")
    ].join("-");

    // 09:00 AM to 04:30 PM start times, 30-minute appointments.
    for (let hour = 9; hour < 17; hour++) {
      for (const minute of [0, 30]) {
        const start = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
        const endDate = new Date(2000, 0, 1, hour, minute + 30);
        const end = `${String(endDate.getHours()).padStart(2, "0")}:${String(endDate.getMinutes()).padStart(2, "0")}:00`;
        rows.push([date, start, end]);
      }
    }
  }

  if (!rows.length) return;
  const placeholders = rows.map(() => "(?, ?, ?)").join(", ");
  const values = rows.flat();
  await pool.query(
    `INSERT IGNORE INTO slots (slot_date, start_time, end_time) VALUES ${placeholders}`,
    values
  );
}

module.exports = seedSlots;
