import { useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { CREW_CATEGORIES, ownsCrewCall, saveCrewCall } from "./crewCallStorage";
import useCrewCalls from "./useCrewCalls";
import "./CreateCrewCall.css";

export default function CreateCrewCall() {
  const { callId } = useParams();
  const account = useOutletContext();
  const { calls, loading, error } = useCrewCalls();
  if (loading) return null;
  const call = calls.find(item => String(item.id) === callId);
  if (error || (callId && (!call || !ownsCrewCall(account, call)))) {
    return <main className="create-crew-call-page"><BackLink to="/crew-calls">Back to Crew Calls</BackLink>
      <h1>{error || "Listing unavailable"}</h1></main>;
  }
  return <CrewCallForm key={callId || "new"} call={call} account={account} />;
}

function CrewCallForm({ call, account }) {
  const navigate = useNavigate();
  const [categories, setCategories] = useState(call?.categories || []);
  const [error, setError] = useState("");
  const back = call ? `/crew-calls/${call.id}` : "/crew-calls";
  function submit(event) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const id = saveCrewCall(account, call && String(call.id), { ...form, categories });
      navigate(`/crew-calls/${encodeURIComponent(id)}`);
    } catch (err) { setError(err.message); }
  }
  function toggle(category) {
    setCategories(categories.includes(category) ? categories.filter(item => item !== category) : [...categories, category]);
  }

  return <main className="create-crew-call-page">
    <BackLink to={back}>{call ? "Back to listing" : "Back to Crew Calls"}</BackLink>
    <header className="create-crew-call-heading"><h1>{call ? "Edit Crew Call" : "Create Crew Call"}</h1>
      <p>Posting as {account.name}</p></header>
    <form className="create-crew-call-form" onSubmit={submit}>
      <section className="create-form-section">
        <h2>About the opportunity</h2>
        <label className="create-field">Title
          <input name="title" defaultValue={call?.title} required />
        </label>
        <label className="create-field">Description
          <textarea name="description" rows="4" defaultValue={call?.description} required />
        </label>
        <div role="group" aria-label="Categories">
          <strong>Categories</strong>
          <div className="create-category-options">{CREW_CATEGORIES.map(category =>
            <button key={category} type="button" className="create-category-option"
              aria-pressed={categories.includes(category)} onClick={() => toggle(category)}>{category}</button>)}</div>
        </div>
      </section>
      <section className="create-form-section">
        <h2>Your team</h2>
        <div className="create-field-row">
          <label className="create-field">Current team size
            <input name="currentTeamSize" type="number" min="0" step="1" defaultValue={call?.currentTeamSize ?? 0} required />
          </label>
          <label className="create-field">Number of openings
            <input name="openings" type="number" min="1" step="1" defaultValue={call?.openings ?? 1} required />
          </label>
        </div>
        <label className="create-field">Required skills (comma-separated)
          <input name="requiredSkills" defaultValue={call?.requiredSkills?.join(", ")} required />
        </label>
        <label className="create-field">Project deadline (optional)
          <input name="deadline" type="date" defaultValue={call?.deadline} />
        </label>
        <label className="create-field">Contact information (optional)
          <input name="contactInformation" defaultValue={call?.contactInformation} />
          <small>Shared with accepted applicants.</small>
        </label>
      </section>
      {error && <p role="alert" className="create-form-error">{error}</p>}
      <div className="create-form-actions">
        <button type="button" className="create-cancel-button" onClick={() => navigate(back)}>Cancel</button>
        <button className="create-submit-button">{call ? "Save changes" : "Publish Crew Call"}</button>
      </div>
    </form>
  </main>;
}
