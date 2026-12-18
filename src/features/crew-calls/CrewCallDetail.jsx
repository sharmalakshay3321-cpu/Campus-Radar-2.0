import { Archive, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { getPublicIdentity } from "../profiles/avatars";
import useCrewCalls from "./useCrewCalls";
import CrewBookmark from "./CrewBookmark";
import { applicationCallId, manageCrewCall, myApplication, ownsCrewCall, remainingOpenings, skillList, submitCrewApplication } from "./crewCallStorage";
import "./CrewCallDetail.css";

function ApplyDialog({ account, call }) {
  const dialog = useRef(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function submit(event) {
    event.preventDefault();
    try {
      submitCrewApplication(account, String(call.id), Object.fromEntries(new FormData(event.currentTarget)));
      navigate("/crew-calls/my-applications");
    } catch (err) {
      setError(err.message);
    }
  }

  return <>
    <button className="ccd-apply-button" onClick={() => dialog.current.showModal()}>Apply to Join</button>
    <dialog className="ccd-modal" ref={dialog} aria-labelledby="apply-title">
      <h2 id="apply-title">Apply to join {call.title}</h2>
      <p className="ccd-modal-intro">Applying as {account.name}</p>
      <form className="ccd-application-form" onSubmit={submit}>
        <label>Your skills (comma-separated)
          <input name="skills" defaultValue={skillList(account.skills).join(", ")} />
        </label>
        <label>Reason to join<textarea name="reasonToJoin" required rows="3" /></label>
        <label>Contact information<input name="contactInformation" required />
          <small>Shared with the poster after acceptance.</small>
        </label>
        {error && <p role="alert" className="ccd-form-error">{error}</p>}
        <div className="ccd-modal-actions">
          <button type="button" className="ccd-cancel-button" onClick={() => dialog.current.close()}>Cancel</button>
          <button className="ccd-apply-button">Submit application</button>
        </div>
      </form>
    </dialog>
  </>;
}

export default function CrewCallDetail() {
  const { callId } = useParams();
  const account = useOutletContext();
  const navigate = useNavigate();
  const data = useCrewCalls();
  const [error, setError] = useState("");
  const call = data.calls.find(item => String(item.id) === callId);
  const owner = ownsCrewCall(account, call);
  const open = call?.status === "active";
  const applications = data.applications.filter(item => applicationCallId(item) === callId);
  const mine = applications.filter(item => myApplication(item, account));
  const accepted = mine.some(item => item.status === "accepted");
  if (data.loading) return null;
  if (!call || (!open && !owner)) {
    return <main className="ccd-page"><div className="ccd-container">
      <BackLink to="/crew-calls">Back to Crew Calls</BackLink>
      <h1>{data.error || (call ? "This Crew Call is closed" : "Crew Call not found")}</h1>
      {mine.length > 0 && <Link to="/crew-calls/my-applications">View your application</Link>}
    </div></main>;
  }
  const poster = getPublicIdentity(call.createdById, call.createdByType);
  function manage(action) {
    const prompt = action === "delete" ? "Permanently delete this listing, its applications and bookmarks?"
      : "Close this listing permanently and reject its pending applications?";
    if (!window.confirm(prompt)) return;
    try {
      manageCrewCall(account, callId, action);
      navigate(action === "delete" ? "/crew-calls" : "/archive");
    } catch (err) {
      setError(err.message);
    }
  }

  return <main className="ccd-page"><div className="ccd-container">
    <BackLink to="/crew-calls">Back to Crew Calls</BackLink>
    <article className="ccd-detail-card">
      <header className="ccd-header">
        <div className="ccd-header-tools">
          <div className="ccd-eyebrow">The campus collaboration corner</div>
          {owner && <details className="ccd-manage">
            <summary><MoreHorizontal size={18} aria-hidden="true" /> Manage listing</summary>
            <div className="ccd-manage-options">
              <Link to={`/crew-calls/${callId}/edit`}><Pencil size={16} /> Edit listing</Link>
              {open && <button onClick={() => manage("close")}><Archive size={16} /> Close listing</button>}
              <button className="ccd-manage-delete" onClick={() => manage("delete")}><Trash2 size={16} /> Delete listing</button>
            </div>
          </details>}
        </div>
        <div className="ccd-heading-row">
          <h1>{call.title}</h1>
          <span className={open ? "ccd-status" : "ccd-status ccd-status-closed"}>
            {open ? "Open listing" : "Closed listing"}
          </span>
        </div>
        <div className="ccd-categories">
          {call.categories.map(category => <span className="ccd-category" key={category}>{category}</span>)}
        </div>
        {error && <p role="alert">{error}</p>}
      </header>
      <section className="ccd-section">
        <h2>About this opportunity</h2>
        <p className="ccd-description">{call.description}</p>
      </section>
      <section className="ccd-section">
        <h2>Team overview</h2>
        <div className="ccd-overview-grid">
          <div className="ccd-overview-item">
            <span className="ccd-overview-label">Current team size</span>
            <strong>{call.currentTeamSize}</strong>
          </div>
          <div className="ccd-overview-item">
            <span className="ccd-overview-label">Openings</span>
            <strong>{remainingOpenings(call, applications)}</strong>
          </div>
        </div>
      </section>
      <section className="ccd-section">
        <h2>Required skills</h2>
        <div className="ccd-skills">
          {call.requiredSkills.map(skill => <span className="ccd-skill" key={skill}>{skill}</span>)}
        </div>
      </section>
      {call.deadline && (
        <section className="ccd-section">
          <h2>Project deadline</h2>
          <time dateTime={call.deadline}>
            {new Date(call.deadline).toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" })}
          </time>
        </section>
      )}
      {accepted && call.contactInformation && (
        <section className="ccd-section">
          <h2>Poster contact</h2>
          <p>{call.contactInformation}</p>
        </section>
      )}
      <section className="ccd-poster-section">
        {poster && <div className="ccd-poster-mark"><img className="app-shell__avatar-image" src={poster.avatar} alt="" /></div>}
        <div className="ccd-poster-copy"><span className="ccd-overview-label">Posted by</span>
          <strong>{poster?.name || call.posterName || "Campus member"}</strong></div>
        {poster && <Link className="ccd-profile-link" to={poster.to}>View profile</Link>}
      </section>
      <footer className="ccd-actions">
        {open && <CrewBookmark callId={callId} />}
        {owner && <div className="ccd-owner-actions"><span>{applications.length} applications received</span>
          <Link className="ccd-apply-button" to={`/crew-calls/${callId}/applications`}>View Applicants</Link></div>}
        {mine.length > 0 && <Link to="/crew-calls/my-applications">View your application status</Link>}
        {open && !owner && !mine.length && account.userType === "student" && <ApplyDialog key={callId} account={account} call={call} />}
      </footer>
    </article>
  </div></main>;
}
