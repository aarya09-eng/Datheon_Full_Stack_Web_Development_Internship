const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

export const getSlots = (date) => request(`/slots?date=${encodeURIComponent(date)}`);
export const createBooking = (details) => request("/bookings", {
  method: "POST",
  body: JSON.stringify(details)
});
export const getBooking = (reference) => request(`/bookings/${encodeURIComponent(reference)}`);
export const cancelBooking = (reference) => request(`/bookings/${encodeURIComponent(reference)}`, {
  method: "DELETE"
});
