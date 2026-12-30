const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export async function getPoll() {
  const response = await fetch(`${API_URL}/poll`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Could not load poll.");
  return data;
}

export async function submitVote(optionId, voterToken) {
  const response = await fetch(`${API_URL}/poll/vote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ optionId, voterToken })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Could not submit vote.");
  return data;
}

export function createEventsUrl() {
  return `${API_URL}/events`;
}
