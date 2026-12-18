import { useEffect, useState } from "react";
import { includesUser, list, members, number } from "./gatherStorage";
import "./GatherPoll.css";

export default function GatherPoll({ post, user, onVote, compact = false }) {
  const [choices, setChoices] = useState([]);
  const [now, setNow] = useState(Date.now);
  const expiry = Date.parse(post.expiresAt);
  const expired = now >= expiry;
  const ballot = list(post.voterIds).find(entry => includesUser([entry], user));
  const voted = ballot !== undefined;
  const locked = expired || voted;
  const selected = locked ? list(ballot?.choices) : choices;
  const votes = post.votes || {};
  // Multiple-choice percentages use total selections across all ballots.
  const total = post.options.reduce((sum, option) => sum + number(votes[option]), 0);
  const voters = members(post.voterIds).length;

  useEffect(() => {
    // Long polls can exceed the browser's maximum timeout. Wake at least daily.
    if (!Number.isFinite(expiry) || now >= expiry) return;
    const delay = Math.max(0, Math.min(expiry - Date.now(), 86400000));
    const timer = setTimeout(() => setNow(Date.now()), delay);
    return () => clearTimeout(timer);
  }, [expiry, now]);

  function choose(option) {
    if (!post.allowMultiple) setChoices([option]);
    else if (choices.includes(option)) setChoices(choices.filter(value => value !== option));
    else setChoices([...choices, option]);
  }

  return <section className={compact ? "gather-page__poll-options" : "gather-detail-poll"} aria-label="Poll ballot">
    <div className="gather-poll-heading">
      {!compact && <h2>{voted || expired ? "Poll results" : "Cast your vote"}</h2>}
      <span>{expired ? "Closed" : Number.isFinite(expiry) ? "Open until " + new Date(expiry).toLocaleString() : "No closing date"}</span>
    </div>
    {post.options.map(option => {
      const tally = number(votes[option]);
      const percent = total ? Math.round(100 * tally / total) : 0;
      return <button key={option} type="button" className={compact ? "gather-page__poll-option" : "gather-detail-vote"}
        aria-pressed={selected.includes(option)}
        disabled={locked} onClick={() => choose(option)}>
        <span>{selected.includes(option) ? "✓ " : ""}{option}</span>
        {compact ? <span className="gather-page__poll-bar" style={{ width: percent + "%" }} /> :
          <span className="gather-detail-vote-track"><i style={{ width: percent + "%" }} /></span>}
        <strong>{tally} · {percent}%</strong>
      </button>;
    })}
    {!locked && <div className="gather-poll-actions">
      <button type="button" disabled={!choices.length} onClick={() => onVote(choices)}>
        Submit vote
      </button>
    </div>}
    <small>
      {total} selections{voters > 0 && ` · ${voters} recorded voter${voters === 1 ? "" : "s"}`}
      {voted && " · Your vote is recorded"}
      {!locked && post.allowMultiple && " · Choose all that apply"}
    </small>
  </section>;
}
