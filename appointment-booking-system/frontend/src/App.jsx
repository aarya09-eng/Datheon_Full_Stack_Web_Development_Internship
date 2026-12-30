import { useEffect, useMemo, useState } from "react";
import { cancelBooking, createBooking, getBooking, getSlots } from "./api";

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTime(time) {
  const [hours, minutes] = String(time).split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
}

export default function App() {
  const today = useMemo(() => localDateString(new Date()), []);
  const [date, setDate] = useState(today);
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [booking, setBooking] = useState(null);
  const [lookupRef, setLookupRef] = useState("");
  const [lookup, setLookup] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadSlots(selectedDate = date) {
    setLoadingSlots(true);
    setError("");
    try {
      const data = await getSlots(selectedDate);
      setSlots(data.slots);
      setSelectedSlot(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingSlots(false);
    }
  }

  useEffect(() => { loadSlots(date); }, [date]);

  async function handleBook(event) {
    event.preventDefault();
    if (!selectedSlot) return setError("Please select an available time.");
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      const result = await createBooking({
        slotId: selectedSlot.id,
        name: form.name,
        email: form.email,
        phone: form.phone
      });
      setBooking(result.booking);
      setForm({ name: "", email: "", phone: "" });
      await loadSlots(date);
      setMessage("Your appointment is confirmed.");
    } catch (err) {
      setError(err.message);
      await loadSlots(date);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLookup(event) {
    event.preventDefault();
    setError("");
    setLookup(null);
    try {
      const result = await getBooking(lookupRef.trim());
      setLookup(result.booking);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCancel(reference) {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) return;
    setError("");
    try {
      const result = await cancelBooking(reference);
      setMessage(result.message);
      setBooking(null);
      setLookup(null);
      await loadSlots(date);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">T</span> TimeSlot</a>
        <span className="top-note"><span className="live-dot" /> Simple, secure scheduling</span>
      </header>

      <main>
        <section className="hero">
          <div className="eyebrow"><span /> APPOINTMENT SCHEDULING</div>
          <h1>Make time for<br /><span>what matters.</span></h1>
          <p>Choose a time that works for you. Booking an appointment has never been easier.</p>
        </section>

        {(error || message) && (
          <div className={`alert ${error ? "alert-error" : "alert-success"}`}>
            {error || message}
            <button onClick={() => { setError(""); setMessage(""); }} aria-label="Dismiss">×</button>
          </div>
        )}

        {booking && (
          <section className="confirmation panel">
            <div className="success-icon">✓</div>
            <div>
              <div className="eyebrow">BOOKING CONFIRMED</div>
              <h2>You're all set, {booking.name}!</h2>
              <p>Your reference number is <strong>{booking.reference}</strong>.</p>
              <button className="text-button" onClick={() => handleCancel(booking.reference)}>Cancel this appointment</button>
            </div>
          </section>
        )}

        <div className="content-grid">
          <section className="panel booking-panel">
            <div className="panel-heading">
              <div><div className="step-label">STEP 01</div><h2>Choose a date</h2></div>
              <span className="calendar-icon">▦</span>
            </div>
            <label className="field-label" htmlFor="appointment-date">Appointment date</label>
            <input id="appointment-date" className="date-input" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
            <div className="date-caption">{formatDate(date)}</div>

            <div className="divider" />
            <div className="panel-heading slots-heading">
              <div><div className="step-label">STEP 02</div><h2>Available times</h2></div>
              <span className="availability-count">{slots.filter(s => s.status === "AVAILABLE").length} available</span>
            </div>
            {loadingSlots ? <p className="muted">Loading available times...</p> : (
              <div className="slots-grid">
                {slots.length === 0 ? <p className="muted">No slots found for this date. Try another date.</p> :
                  slots.map(slot => (
                    <button
                      key={slot.id}
                      disabled={slot.status !== "AVAILABLE"}
                      className={`slot-button ${selectedSlot?.id === slot.id ? "selected" : ""} ${slot.status === "BOOKED" ? "booked" : ""}`}
                      onClick={() => setSelectedSlot(slot)}
                    >
                      {formatTime(slot.start_time)}
                      {slot.status === "BOOKED" && <small>Booked</small>}
                    </button>
                  ))
                }
              </div>
            )}
            <div className="legend"><span><i className="legend-free" /> Available</span><span><i className="legend-selected" /> Selected</span><span><i className="legend-booked" /> Booked</span></div>
          </section>

          <section className="panel details-panel">
            <div className="step-label">STEP 03</div>
            <h2>Your details</h2>
            <p className="panel-description">Add your contact details to confirm your appointment.</p>
            {selectedSlot && (
              <div className="selected-summary">
                <span className="summary-icon">◷</span>
                <div><small>SELECTED APPOINTMENT</small><strong>{formatTime(selectedSlot.start_time)} – {formatTime(selectedSlot.end_time)}</strong><span>{formatDate(date)}</span></div>
              </div>
            )}
            <form onSubmit={handleBook}>
              <label htmlFor="name">Full name</label>
              <input id="name" required minLength="2" maxLength="100" placeholder="e.g. Aarya Dharme" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              <label htmlFor="email">Email address</label>
              <input id="email" type="email" required placeholder="you@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              <label htmlFor="phone">Phone number</label>
              <input id="phone" type="tel" required minLength="7" maxLength="20" placeholder="+91 98765 43210" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              <button className="primary-button" type="submit" disabled={!selectedSlot || submitting}>
                {submitting ? "Confirming..." : "Confirm appointment"} <span>→</span>
              </button>
            </form>
            <p className="secure-note">▣ Your details are securely stored for this booking.</p>
          </section>
        </div>

        <section className="panel lookup-panel">
          <div><div className="step-label">MANAGE YOUR BOOKING</div><h2>Already booked?</h2><p className="panel-description">Enter your 12-character reference to view or cancel your appointment.</p></div>
          <form className="lookup-form" onSubmit={handleLookup}>
            <input aria-label="Booking reference" required minLength="12" maxLength="12" placeholder="e.g. A1B2C3D4E5F6" value={lookupRef} onChange={e => setLookupRef(e.target.value.toUpperCase())} />
            <button className="secondary-button" type="submit">Find booking</button>
          </form>
          {lookup && (
            <div className="lookup-result">
              <div><strong>{lookup.name}</strong><span>{lookup.reference} · {lookup.status}</span><span>{lookup.slot_date} · {formatTime(lookup.start_time)}</span></div>
              {lookup.status === "CONFIRMED" && <button className="text-button" onClick={() => handleCancel(lookup.reference)}>Cancel booking</button>}
            </div>
          )}
        </section>
      </main>

      <footer><span>© {new Date().getFullYear()} TimeSlot</span><span>Thoughtful scheduling, made simple.</span></footer>
    </div>
  );
}
