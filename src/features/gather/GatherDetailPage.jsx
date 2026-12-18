import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Bookmark, ChartNoAxesColumn, Heart, Lightbulb, MessageCircle, Pencil, Trash2 } from "lucide-react";
import BackLink from "../../components/BackLink";
import { getPublicIdentity } from "../profiles/avatars";
import { changePost, count, countLabel, deletePost, findPost, getIdentity, includesUser, isOwner, isSaved, list, stages, toggleSaved } from "./gatherStorage";
import GatherPoll from "./GatherPoll";
import { PitchProgress, Proposal } from "./PitchDetails";
import "./GatherForms.css";

function dateLabel(value) {
  return Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"}) : "";
}

export default function GatherDetailPage() {
  const { postId } = useParams();
  return <GatherPost key={postId} id={postId} />;
}

function GatherPost({ id }) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getIdentity();
  const [post,setPost] = useState(()=>findPost(id));
  const [notice,setNotice] = useState(location.state?.notice || "");
  const [comment,setComment] = useState("");
  const [reply,setReply] = useState(null);
  useEffect(()=>{
    const refresh = ()=>setPost(findPost(id));
    window.addEventListener("storage",refresh);
    window.addEventListener("focus",refresh);
    return ()=>{window.removeEventListener("storage",refresh);window.removeEventListener("focus",refresh);};
  },[id]);

  function act(action,value) {
    try {
      if (action==="delete") {
        if (!window.confirm("Permanently delete this post and its comments?")) return;
        deletePost(id,user);
        navigate("/gather");
        return;
      }
      if (action==="bookmark") toggleSaved(id,user);
      else changePost(id,user,action,value);
      if (action==="comment") {setComment("");setReply(null);}
      setNotice(action==="comment" ? "Comment added." : "Changes saved.");
    } catch (error) {
      setNotice(error.message);
    }
    setPost(findPost(id));
  }
  const back = <header className="gather-form-header"><BackLink to="/gather">Back to Gather</BackLink></header>;
  if (!post || !user) return <main className="gather-form-page">{back}<section className="gather-detail-shell"><h1>This post isn't here</h1><Link to="/gather">Return to Gather</Link></section></main>;
  const owned = isOwner(post,user);
  const author = getPublicIdentity(post.createdById ?? post.createdBy,post.createdByType);
  const pitch = post.postType==="pitch";
  const TypeIcon = { pitch: Lightbulb, discussion: MessageCircle, poll: ChartNoAxesColumn }[post.postType];
  const liked = includesUser(post.reactions,user);
  const supported = includesUser(post.supporters,user);
  const saved = isSaved(id,user);
  const comments = list(post.comments).filter(c=>typeof c==="string" || (c && typeof c.content==="string"));
  return <main className="gather-form-page">{back}
    <section className="gather-detail-shell">
      <article className="gather-detail-card">
        <header className={`gather-story-header ${post.postType}`}>
          <div className="gather-detail-meta">
            <span className="gather-detail-type"><TypeIcon size={16} aria-hidden="true" />{post.postType}</span>
            <span>{dateLabel(post.createdAt)}</span>
          </div>
          <h1>{post.title || "Untitled post"}</h1>
          <p className="gather-detail-content">{post.content}</p>
          {!!post.tags.length && <div className="gather-detail-tags">{post.tags.map((tag, i) => <span key={i}>#{tag}</span>)}</div>}
          <div className="gather-detail-author">
            <span className="gather-detail-avatar">{author ? <img src={author.avatar} alt="" /> : post.authorInitials || "CR"}</span>
            <div>
              <b>{author ? <Link to={author.to}>{author.name}</Link> : post.authorName || "Campus member"}</b>
              <small>{post.createdByType === "club" ? "Club account" : "Campus community"}{post.category && ` · ${post.category}`}</small>
            </div>
          </div>
        </header>
        {post.postType==="poll" && <GatherPoll post={post} user={user} onVote={choices=>act("vote",choices)} />}
        {pitch && <>
          <Proposal post={post} /><PitchProgress post={post} />
          <section className="gather-participation"><h2>Community</h2>
            <p>{countLabel(post, "supporters")}</p>
            {owned && <p>Other accounts can support your Pitch.</p>}
            <div className="gather-detail-actions"><button disabled={owned} aria-pressed={supported} onClick={()=>act("supporters")}><Heart size={16} aria-hidden="true" />{supported ? "Withdraw support" : "Support"}</button>
            </div>
          </section>
        </>}
        <div className="gather-detail-actions">
          {!pitch && <button aria-pressed={liked} aria-label={liked ? "Remove reaction" : "React"} title={liked ? "Remove reaction" : "React"} onClick={()=>act("reactions")}><Heart size={18} fill={liked ? "currentColor" : "none"} aria-hidden="true" />{count(post,"reactions")}</button>}
          <button aria-pressed={saved} aria-label={saved ? "Unsave post" : "Save post"} title={saved ? "Unsave post" : "Save post"} onClick={()=>act("bookmark")}><Bookmark size={18} fill={saved ? "currentColor" : "none"} aria-hidden="true" /></button>
        </div>
        {owned && <section className="gather-management"><h2>Manage {post.postType}</h2>
          {pitch && <label>Pitch stage <select value={post.status} onChange={e=>act("status",e.target.value)}>{Object.entries(stages).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}
          <div className="gather-detail-actions"><Link to={`/gather/${encodeURIComponent(id)}/edit`}><Pencil size={15} aria-hidden="true" />Edit {post.postType}</Link>
            <button className="gather-delete" onClick={()=>act("delete")}><Trash2 size={15} aria-hidden="true" />Delete {post.postType}</button></div>
        </section>}
      </article>
      <section className="gather-comments"><div className="gather-comments-heading"><h2>Conversation</h2><span>{countLabel(post, "comments")}</span></div>
        <form onSubmit={e=>{e.preventDefault();act("comment",{content:comment,parentId:reply?.id});}}>
          <label htmlFor="gather-comment">{reply ? `Reply to ${reply.authorName || "comment"}` : "Add a comment"}</label>
          <textarea id="gather-comment" required maxLength={5000} rows={3} value={comment} onChange={e=>setComment(e.target.value)} />
          <div className="gather-comment-actions">{reply && <button type="button" onClick={()=>setReply(null)}>Cancel reply</button>}<button type="submit">{reply ? "Post reply" : "Post comment"}</button></div>
        </form>
        {!comments.length && <p className="gather-comments-empty">No comments yet.</p>}
        {comments.map((c,i)=>{
          const person = getPublicIdentity(c.userId,c.authorType);
          const name = person?.name || (typeof c.authorName==="string" && c.authorName) || "Campus member";
          const parent = c.parentId && comments.find(entry=>entry.id===c.parentId);
          return <article key={c.id || i} className={`gather-comment ${c.parentId ? "gather-reply" : ""}`}>
            <span className="gather-detail-avatar">{person ? <img className="app-shell__avatar-image" src={person.avatar} alt="" /> : name[0]}</span>
            <div className="gather-comment-body"><div><b>{person ? <Link to={person.to}>{name}</Link> : name}</b><small>{dateLabel(c.createdAt)}</small></div>
              {parent && <small>Reply to {typeof parent.authorName === "string" && parent.authorName || "comment"}</small>}<p>{typeof c==="string" ? c : c.content}</p>
              {c.id && !c.parentId && <button type="button" onClick={()=>{setReply(c);document.getElementById("gather-comment")?.focus();}}>Reply</button>}
            </div></article>;
        })}
      </section>
      {notice && <div className="gather-detail-notice"><span role="status">{notice}</span><button type="button" aria-label="Dismiss message" onClick={()=>setNotice("")}>×</button></div>}
    </section></main>;
}
