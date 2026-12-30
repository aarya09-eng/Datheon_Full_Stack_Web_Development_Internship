const pool = require("../config/db");

async function seedPoll() {
  const [polls] = await pool.query("SELECT id FROM polls WHERE is_active = TRUE ORDER BY id LIMIT 1");
  let pollId;

  if (polls.length) {
    pollId = polls[0].id;
  } else {
    const [result] = await pool.execute(
      "INSERT INTO polls (question, is_active) VALUES (?, TRUE)",
      ["Which feature should we build next?"]
    );
    pollId = result.insertId;
  }

  const options = ["AI-powered study planner", "Collaborative notes", "Daily coding challenges", "Placement preparation tracker"];
  for (let i = 0; i < options.length; i++) {
    await pool.execute(
      "INSERT IGNORE INTO poll_options (poll_id, option_text, display_order) VALUES (?, ?, ?)",
      [pollId, options[i], i + 1]
    );
  }
  return pollId;
}

async function getResults(pollId) {
  const [pollRows] = await pool.execute(
    "SELECT id, question FROM polls WHERE id = ? AND is_active = TRUE",
    [pollId]
  );
  if (!pollRows.length) return null;

  const [options] = await pool.execute(
    `SELECT o.id, o.option_text AS label, COUNT(v.id) AS votes
     FROM poll_options o
     LEFT JOIN votes v ON v.option_id = o.id AND v.poll_id = o.poll_id
     WHERE o.poll_id = ?
     GROUP BY o.id, o.option_text, o.display_order
     ORDER BY o.display_order, o.id`,
    [pollId]
  );

  const totalVotes = options.reduce((sum, option) => sum + Number(option.votes), 0);
  return {
    id: pollRows[0].id,
    question: pollRows[0].question,
    totalVotes,
    options: options.map(option => ({
      id: option.id,
      label: option.label,
      votes: Number(option.votes),
      percentage: totalVotes ? Math.round((Number(option.votes) / totalVotes) * 100) : 0
    }))
  };
}

module.exports = { seedPoll, getResults };
