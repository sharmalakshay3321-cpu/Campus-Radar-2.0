import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Lightbulb } from "lucide-react";
import BackLink from "../../components/BackLink";
import { categories, findPost, getIdentity, hasVotes, isOwner, publish } from "./gatherStorage";
import discussionIcon from "../../assets/gather-discussion-icon.webp";
import pollIcon from "../../assets/gather-poll-icon.webp";
import "./GatherForms.css";

const proposalFields = [
  ["problemStatement","Problem statement",true], ["proposedSolution","Proposed solution",true],
  ["expectedImpact","Expected impact"],
];
const splitList = value => value.split(",").map(v=>v.trim()).filter(Boolean);

export default function GatherCreatePage() {
  const { postId } = useParams();
  const [params] = useSearchParams();
  const original = postId && findPost(postId);
  if (postId && (!original || !isOwner(original,getIdentity()))) {
    return <main className="gather-form-page"><BackLink to="/gather">Back to Gather</BackLink><h1>Post editing unavailable</h1></main>;
  }
  return <GatherForm key={postId || "new"} original={original} initialType={params.get("type")} />;
}

function GatherForm({ original,initialType }) {
  const navigate = useNavigate();
  const user = getIdentity();
  const [type,setType] = useState(original?.postType || (["pitch","poll"].includes(initialType) ? initialType : "discussion"));
  const [draft,setDraft] = useState({
    title:"",content:"",category:"Campus Life",expiry:"7",allowMultiple:false,
    ...original, options:original?.options?.length ? original.options : ["",""],
    tags:original?.tags.join(", ") || "",
  });
  const [error,setError] = useState("");
  const locked = original && hasVotes(original);

  function update(key,value) {
    setDraft(previous=>({...previous,[key]:value}));
    setError("");
  }
  function submit(event) {
    event.preventDefault();
    try {
      const values = { ...draft, tags: splitList(draft.tags) };
      const id = publish(user,type,values,original?.id);
      navigate(`/gather/${encodeURIComponent(id)}`,{state:{notice:original ? "Changes saved." : "Post published."}});
    } catch (err) {
      setError(err.message);
    }
  }

  return <main className="gather-form-page">
    <header className="gather-form-header"><BackLink to="/gather">Back to Gather</BackLink></header>
    <section className="gather-form-shell">
      <div className="gather-form-kicker">Campus Radar / Gather</div>
      <h1>{original ? `Edit ${type}` : <>Create something <em>together.</em></>}</h1>
      {!original && <>
        <p className="gather-form-lead">Start a conversation, ask your community, or help shape campus life.</p>
        <div className="gather-type-picker" role="group" aria-label="Post type">
          {[["discussion","Discussion","Ask & share",discussionIcon],["poll","Poll","Decide together",pollIcon],["pitch","Pitch","Propose an idea"]].map(([key,label,hint,icon])=>
            <button key={key} type="button" className={type===key ? "active" : ""} aria-pressed={type===key}
              onClick={()=>{setType(key);setError("");}}>
              {icon ? <img className="gather-type-icon" src={icon} alt="" /> : <span className="gather-pitch-icon"><Lightbulb size={25} aria-hidden="true" /></span>}
              <b>{label}</b><small>{hint}</small>
            </button>)}
        </div>
      </>}
      <form onSubmit={submit} className="gather-form">
        <label>Title <span>Required</span><input name="title" maxLength={140} value={draft.title} onChange={e=>update("title",e.target.value)} required /></label>
        <label>{type==="pitch" ? "Short summary" : "Details"} <span>Required</span>
          <textarea name="content" rows={type==="pitch" ? 3 : 5} maxLength={type==="pitch" ? 240 : 5000} value={draft.content} onChange={e=>update("content",e.target.value)} required /></label>
        <div className="gather-form-two">
          <label>Category<select name="category" value={draft.category} onChange={e=>update("category",e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
          <label>Tags <small>(comma separated, up to 8)</small><input name="tags" value={draft.tags} onChange={e=>update("tags",e.target.value)} /></label>
        </div>
        {type==="pitch" && <fieldset className="gather-proposal-fields"><legend>Your proposal</legend>{proposalFields.map(([key,label,required])=><label key={key}>{label} {required && <span>Required</span>}
          <textarea rows={required ? 3 : 2} name={key} maxLength={5000} required={Boolean(required)} value={draft[key] || ""} onChange={e=>update(key,e.target.value)} /></label>)}</fieldset>}
        {type==="poll" && <section className="gather-poll-config">
          <h2>Poll options</h2><p>{locked ? "Voting has started. Options and voting mode are fixed." : "Add 2–10 distinct options."}</p>
          {draft.options.map((o,i)=><div className="gather-option-row" key={i}>
            <input aria-label={`Option ${i+1}`} disabled={locked} maxLength={100} value={o} onChange={e=>update("options",draft.options.map((x,j)=>j===i ? e.target.value : x))} />
            {!locked && draft.options.length>2 && <button type="button" aria-label={`Remove option ${i+1}`} onClick={()=>update("options",draft.options.filter((_,j)=>i!==j))}>×</button>}
          </div>)}
          {!locked && draft.options.length<10 && <button className="gather-add-option" type="button" onClick={()=>update("options",[...draft.options,""])}>＋ Add option</button>}
          <label className="gather-check"><input type="checkbox" disabled={locked} checked={draft.allowMultiple} onChange={e=>update("allowMultiple",e.target.checked)} /> Allow voters to select multiple options</label>
          {!original && <label>Poll closes in<select value={draft.expiry} onChange={e=>update("expiry",e.target.value)}>{[1,3,7,14,30].map(n=><option value={n} key={n}>{n} {n===1?"day":"days"}</option>)}</select></label>}
        </section>}
        {error && <p className="gather-form-error" role="alert">{error}</p>}
        <div className="gather-form-actions"><Link to={original ? `/gather/${encodeURIComponent(original.id)}` : "/gather"}>Cancel</Link>
          <button type="submit">{original ? "Save changes" : `Publish ${type}`}</button>
        </div>
      </form>
    </section>
  </main>;
}
