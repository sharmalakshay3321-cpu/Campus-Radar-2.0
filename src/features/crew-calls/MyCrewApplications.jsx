import { useState } from "react";
import { Link, Navigate, useOutletContext } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { getPublicIdentity } from "../profiles/avatars";
import IdentityImage from "../profiles/IdentityImage";
import { changeCrewApplication, myApplication } from "./crewCallStorage";
import useCrewCalls from "./useCrewCalls";
import "../space/SpacePageLayout.css";

const labels = { pending: "Pending", accepted: "Accepted", rejected: "Rejected", withdrawn: "Withdrawn" };

export default function MyCrewApplications() {
  const account = useOutletContext();
  if (account.userType !== "student") return <Navigate replace to="/crew-calls" />;
  return <ApplicationList account={account} />;
}

function ApplicationList({ account }) {
  const { calls, applications, error, loading } = useCrewCalls();
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("All");

  function withdraw(item) {
    if (!window.confirm("Withdraw this application?")) return;
    try {
      changeCrewApplication(account, String(item.crewCallId), item.id, "withdraw");
      setMessage("Application withdrawn.");
    } catch (err) {
      setMessage(err.message);
    }
  }

  if (loading) return null;
  const byId = new Map(calls.map(call => [String(call.id), call]));
  const mine = applications
    .filter(item => myApplication(item, account) && byId.has(String(item.crewCallId)))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const visible = mine.filter(item => filter === "All" || labels[item.status] === filter);

  return (
    <main className="space-page">
      <div className="space-container">
        <BackLink to="/crew-calls">Back to Crew Calls</BackLink>
        <header className="space-header">
          <div>
            <span className="space-eyebrow">Your space</span>
            <h1>My Applications</h1>
            <p className="space-subtitle">
              Follow your Crew Call applications and hear back from the people building a team.
            </p>
          </div>
        </header>
        {error && <p role="alert">{error}</p>}
        {message && <p className="space-notice" role="status">{message}</p>}
        <div className="space-tabs space-controls" role="group" aria-label="Application status">
          {["All", ...Object.values(labels)].map(value => (
            <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}
              className={filter === value ? "space-tab space-tab-active" : "space-tab"}>
              {value}
            </button>
          ))}
        </div>
        <div className="space-grid">
          {visible.map(item => (
            <ApplicationCard key={item.id} item={item} call={byId.get(String(item.crewCallId))} onWithdraw={withdraw} />
          ))}
        </div>
        {!error && !visible.length && (
          <div className="space-empty">
            <h2>{mine.length ? "No matching applications" : "No applications yet"}</h2>
            <Link className="space-view-link" to="/crew-calls">Browse Crew Calls</Link>
          </div>
        )}
      </div>
    </main>
  );
}

function ApplicationCard({ item, call, onWithdraw }) {
  const poster = getPublicIdentity(call.createdById, call.createdByType);
  const open = call.status === "active";
  const status = labels[item.status];
  return (
    <article className="space-card">
      <div>
        <div className="space-card-top">
          <span className="space-type-badge space-type-badge--crewCall">Crew Call</span>
          <span className="space-state" data-state={status}>{status}</span>
        </div>
        <h3>{call.title}</h3>
        {poster ? (
          <Link className="space-poster-link" to={poster.to}>
            <IdentityImage className="space-avatar" name={poster.name} source={poster.avatar} />
            {poster.name}
          </Link>
        ) : call.posterName && <p>{call.posterName}</p>}
        {Number.isFinite(Date.parse(item.createdAt)) && (
          <p className="space-card-meta">
            Applied {new Date(item.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}
          </p>
        )}
        {item.status === "accepted" && call.contactInformation && (
          <p className="space-contact"><strong>Poster contact</strong><br />{call.contactInformation}</p>
        )}
        {!open && <p className="space-card-meta">Listing closed</p>}
      </div>
      {open && (
        <div className="space-card-footer">
          <Link className="space-view-link" to={`/crew-calls/${encodeURIComponent(call.id)}`}>View listing</Link>
          {item.status === "pending" && (
            <button className="space-action-btn" onClick={() => onWithdraw(item)}>Withdraw application</button>
          )}
        </div>
      )}
    </article>
  );
}
