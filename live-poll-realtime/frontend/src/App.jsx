import { useEffect, useState } from "react";
import { createEventsUrl, getPoll, submitVote } from "./api";

function getBrowserToken() {
  const storageKey = "pulsepoll_voter_token";
  let token = localStorage.getItem(storageKey);
  if (!token) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    token = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(storageKey, token);
  }
  return token;
}

export default function App() {
  const [poll, setPoll] = useState(null);
  const [selected, setSelected] = useState(null);
  const [hasVoted, setHasVoted] = useState(localStorage.getItem("pulsepoll_has_voted") === "yes");
  const [connection, setConnection] = useState("connecting");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let source;
    let cancelled = false;

    async function start() {
      try {
        const initial = await getPoll();
        if (!cancelled) setPoll(initial);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }

      if (cancelled) return;
      source = new EventSource(createEventsUrl());

      source.onopen = () => setConnection("connected");
      source.onerror = () => setConnection("reconnecting");
      source.addEventListener("results", event => {
        try {
          setPoll(JSON.parse(event.data));
          setError("");
        } catch {
          setError("Received an invalid live update.");
        }
      });
    }

    start();
    return () => {
      cancelled = true;
      if (source) source.close();
    };
  }, []);

  async function vote() {
    if (!selected || submitting || hasVoted) return;
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const result = await submitVote(selected, getBrowserToken());
      setPoll(result.results);
      setHasVoted(true);
      localStorage.setItem("pulsepoll_has_voted", "yes");
      setNotice("Your vote has been counted. Thanks for participating!");
    } catch (err) {
      if (err.message.toLowerCase().includes("already voted")) {
        setHasVoted(true);
        localStorage.setItem("pulsepoll_has_voted", "yes");
      }
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const total = poll?.totalVotes ?? 0;

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-icon">✳</span> pulse<span>poll</span></a>
        <div className={`connection ${connection}`}>
          <span className="connection-dot" />
          {connection === "connected" ? "Live connection" : connection === "reconnecting" ? "Reconnecting..." : "Connecting..."}
        </div>
      </header>

      <main>
        <section className="intro">
          <div className="live-tag"><span /> LIVE COMMUNITY POLL</div>
          <h1>One question.<br /><span>Everyone's voice.</span></h1>
          <p>Cast your vote and watch the results change live as the community responds.</p>
        </section>

        <section className="poll-card">
          <div className="poll-topline">
            <span className="poll-category">COMMUNITY · QUICK VOTE</span>
            <span className="live-label"><i /> LIVE RESULTS</span>
          </div>

          {loading && !poll ? <div className="loading">Loading the poll...</div> : poll ? (
            <>
              <h2>{poll.question}</h2>
              <p className="instruction">{hasVoted ? "Thanks for voting! Here are the live results." : "Choose one option below to cast your vote."}</p>

              <div className="options">
                {poll.options.map((option, index) => (
                  <button
                    key={option.id}
                    className={`option ${selected === option.id ? "chosen" : ""} ${hasVoted ? "results-mode" : ""}`}
                    onClick={() => !hasVoted && setSelected(option.id)}
                    disabled={hasVoted}
                  >
                    <span className="option-number">{String(index + 1).padStart(2, "0")}</span>
                    <span className="option-content">
                      <span className="option-name">{option.label}</span>
                      {hasVoted && (
                        <span className="bar-track">
                          <span className="bar-fill" style={{ width: `${option.percentage}%` }} />
                        </span>
                      )}
                    </span>
                    {hasVoted ? (
                      <span className="option-score">{option.percentage}%<small>{option.votes} votes</small></span>
                    ) : (
                      <span className="radio-mark">{selected === option.id && <i />}</span>
                    )}
                  </button>
                ))}
              </div>

              {!hasVoted ? (
                <button className="vote-button" onClick={vote} disabled={!selected || submitting}>
                  {submitting ? "Submitting vote..." : "Submit my vote"} <span>↗</span>
                </button>
              ) : (
                <div className="voted-banner"><span>✓</span> Your vote is in. Results are updating live.</div>
              )}

              <div className="poll-footer">
                <span><strong>{total.toLocaleString()}</strong> total votes</span>
                <span>Updates automatically · No refresh needed</span>
              </div>
            </>
          ) : <div className="loading">Poll could not be loaded. Please refresh to try again.</div>}
        </section>

        {error && <div className="message error">{error}</div>}
        {notice && <div className="message success">{notice}</div>}

        <div className="privacy-note"><span>♧</span><p><strong>One browser, one vote.</strong> Your browser is assigned a unique voting token. The server checks it before accepting a vote.</p></div>
      </main>

      <footer><span>© {new Date().getFullYear()} pulsepoll</span><span>Real opinions. Real time.</span></footer>
    </div>
  );
}
