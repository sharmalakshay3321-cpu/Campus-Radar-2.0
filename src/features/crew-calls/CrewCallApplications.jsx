import { useState } from "react";
import { Link, useParams, useOutletContext } from "react-router-dom";
import BackLink from "../../components/BackLink";
import IdentityImage from "../profiles/IdentityImage";
import { getPublicIdentity } from "../profiles/avatars";
import { applicationCallId, changeCrewApplication, ownsCrewCall, studentApplication } from "./crewCallStorage";
import useCrewCalls from "./useCrewCalls";
import "./CrewCallApplications.css";

const tabs = { pending: "Needs review", accepted: "Accepted", rejected: "Rejected", withdrawn: "Withdrawn" };

export default function CrewCallApplications() {
  const { callId } = useParams();
  const account = useOutletContext();
  const data = useCrewCalls();
  const [tab, setTab] = useState("pending");
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState("");
  const call = data.calls.find(item => String(item.id) === callId);
  if (data.loading) return null;
  if (!call || !ownsCrewCall(account, call)) return <main className="crew-apps">
    <BackLink to="/crew-calls">Back to Crew Calls</BackLink>
    <h1>{data.error || (call ? "Applicants are only visible to the creator" : "Crew Call not found")}</h1>
  </main>;

  const applications = data.applications.filter(item => applicationCallId(item) === callId && studentApplication(item));
  const visible = applications.filter(item => item.status === tab);
  const selected = visible.find(item => item.id === selectedId);

  function selectTab(value) {
    setTab(value);
    setSelectedId(null);
    setMessage("");
  }

  function decide(action) {
    try {
      changeCrewApplication(account, callId, selected.id, action);
      setTab(action === "accept" ? "accepted" : "rejected");
      setMessage("Application updated.");
    } catch (error) {
      setMessage(error.message);
    }
  }
  return <main className="crew-apps">
    <BackLink to={`/crew-calls/${callId}`}>Back to listing</BackLink>
    <header className="crew-apps__header">
      <div>
        <span className="crew-apps__eyebrow">Your crew</span>
        <h1>Applications</h1>
        <p>People who want to join <strong>{call.title}</strong>.</p>
      </div>
      <div className="crew-apps__count">
        <strong>{applications.length}</strong>
        <span>Total applications</span>
      </div>
    </header>
    <nav className="crew-apps__tabs" aria-label="Application status">
      {Object.entries(tabs).map(([value, label]) =>
        <button key={value} aria-pressed={value === tab} className={value === tab ? "is-active" : ""}
          onClick={() => selectTab(value)}>
          {label} <span>{applications.filter(item => item.status === value).length}</span>
        </button>)}
    </nav>
    {message && <p className="crew-apps__message" role="status">{message}</p>}
    <div className="crew-apps__layout">
      <section className="crew-apps__list" aria-label="Applicants">
        {!visible.length && <div className="crew-apps__empty"><h2>No applications here yet</h2></div>}
        {visible.map(item => {
          const person = getPublicIdentity(item.applicantId, "student");
          const name = person?.name || item.applicantName;
          return <button key={item.id} aria-pressed={selectedId === item.id}
            className={selectedId === item.id ? "crew-apps__person is-selected" : "crew-apps__person"}
            onClick={() => setSelectedId(item.id)}>
            <IdentityImage className="crew-apps__avatar" name={name} source={person?.avatar} />
            <span className="crew-apps__person-content"><strong>{name}</strong>
              <span className="crew-apps__skill-preview">{item.skills.slice(0, 3).join(" · ")}</span>
              <span className="crew-apps__reason-preview">{item.reasonToJoin}</span></span>
          </button>;
        })}
      </section>
      <section className="crew-apps__detail" aria-label="Application details">
        {selected ? (
          <ApplicationDetails item={selected} onDecision={decide} />
        ) : (
          <div className="crew-apps__detail-placeholder">
            <h2>Choose an application</h2>
            <p>Select a person to review their introduction and skills.</p>
          </div>
        )}
      </section>
    </div>
  </main>;
}

function ApplicationDetails({ item, onDecision }) {
  const identity = getPublicIdentity(item.applicantId, "student");
  return (
    <>
      <div className="crew-apps__applicant-heading">
        <IdentityImage className="crew-apps__avatar crew-apps__avatar--large"
          name={item.applicantName} source={identity?.avatar} />
        <div>
          <span className="crew-apps__eyebrow">Applicant</span>
          <h2>{identity ? <Link to={identity.to}>{identity.name}</Link> : item.applicantName}</h2>
          <span className={`crew-apps__status crew-apps__status--${item.status}`}>{tabs[item.status]}</span>
        </div>
      </div>
      <div className="crew-apps__detail-section">
        <h3>Why they want to join</h3>
        <p>{item.reasonToJoin}</p>
      </div>
      {item.skills.length > 0 && (
        <div className="crew-apps__detail-section">
          <h3>Skills</h3>
          <div className="crew-apps__skills">
            {item.skills.map(skill => <span key={skill}>{skill}</span>)}
          </div>
        </div>
      )}
      {item.status === "accepted" && item.contactInformation && (
        <div className="crew-apps__contact">
          <h3>Applicant contact</h3>
          <p>{item.contactInformation}</p>
        </div>
      )}
      {item.status === "pending" && (
        <div className="crew-apps__decision">
          <button className="crew-apps__reject" onClick={() => onDecision("reject")}>Reject</button>
          <button className="crew-apps__accept" onClick={() => onDecision("accept")}>Accept applicant</button>
        </div>
      )}
    </>
  );
}
