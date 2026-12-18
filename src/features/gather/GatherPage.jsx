import FeatureBanner from "../../components/FeatureBanner";
import { Bookmark, ChartNoAxesColumn, Heart, Lightbulb, List, MessageCircle, Plus, Search } from "lucide-react";
import GatherPoll from "./GatherPoll";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getPublicIdentity } from "../profiles/avatars";
import "./GatherPage.css";
import { getIdentity, getPosts, isSaved, toggleSaved, changePost, count, countLabel, includesUser, isOwner, stages } from "./gatherStorage";
import gatherBanner from "../../assets/gather-courtyard.jpg";

const typeLabels = {
  all: "Everything",
  discussion: "Discussion",
  pitch: "Pitch",
  poll: "Poll",
};

function timeAgo(value) {
  if (!Number.isFinite(Date.parse(value))) return "Date unavailable";
  const minutes = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function PostIcon({ type }) {
  const Icon = { all: List, discussion: MessageCircle, pitch: Lightbulb, poll: ChartNoAxesColumn }[type] || MessageCircle;
  return <Icon size={15} aria-hidden="true" />;
}

function PostCard({ post, user, onAction }) {
  const postType = post.postType;
  const author = getPublicIdentity(post.createdById ?? post.createdBy, post.createdByType);
  const saved = isSaved(post.id,user);
  const owned = isOwner(post,user);
  const supported = includesUser(post.supporters,user);
  const liked = includesUser(post.reactions,user);
  return (
    <article className={`gather-page__post gather-page__post--${postType}`}>
      <div className="gather-page__post-topline">
        <div className="gather-page__author">
          <div className={`gather-page__avatar ${post.createdByType === "club" ? "gather-page__avatar--club" : ""}`}>
            {author ? <img className="app-shell__avatar-image" src={author.avatar} alt="" /> : post.authorInitials || post.authorName?.slice(0, 2).toUpperCase() || "CR"}
          </div>
          <div>
            <div className="gather-page__author-name">
              {author ? <Link to={author.to}>{author.name}</Link> : post.authorName || (post.createdByType === "club" ? "Campus Club" : "Campus Radar student")}
              {post.createdByType === "club" && <span className="gather-page__official">Club</span>}
            </div>
            <div className="gather-page__meta">{timeAgo(post.createdAt)}{post.category && <> <span>·</span> {post.category}</>}</div>
          </div>
        </div>
        <span className={`gather-page__type-pill gather-page__type-pill--${postType}`}>
          <PostIcon type={postType} />
          {typeLabels[postType] || "Discussion"}
        </span>
      </div>

      <Link className="gather-page__post-title-link" to={`/gather/${encodeURIComponent(post.id)}`}>
        <h2 className="gather-page__post-title">{post.title}</h2>
      </Link>
      <p className="gather-page__post-content">{post.content || "Open this post to see more details."}</p>

      {!!post.tags.length && <div className="gather-detail-tags">{post.tags.map((t,i)=><span key={i}>#{t}</span>)}</div>}
      {postType === "pitch" && <div className="gather-page__pitch-progress">
        <div className="gather-page__pitch-progress-top">
          <strong>{stages[post.status]}</strong>
          <span>{countLabel(post, "supporters")}</span>
        </div>
      </div>}
      {postType === "poll" && <GatherPoll post={post} user={user} compact onVote={choices=>onAction(post,"vote",choices)} />}
      <div className="gather-page__post-actions">
        <Link className="gather-page__action" to={`/gather/${encodeURIComponent(post.id)}`}><MessageCircle size={15} aria-hidden="true" />{countLabel(post, "comments")}</Link>
        {postType === "pitch" ? <button className="gather-page__action" type="button" disabled={owned}
          aria-pressed={supported} onClick={()=>onAction(post,"supporters")}>{supported ? "Supported" : "Support"}</button> :
          <button className="gather-page__action" type="button" aria-pressed={liked} aria-label={liked ? "Remove reaction" : "React"} title={liked ? "Remove reaction" : "React"}
            onClick={()=>onAction(post,"reactions")}><Heart size={17} fill={liked ? "currentColor" : "none"} aria-hidden="true" /> {count(post, "reactions")}</button>}
        <span className="gather-page__action-spacer" />
        <button className={`gather-page__save ${saved ? "is-saved" : ""}`} type="button" aria-pressed={saved} onClick={() => onAction(post,"bookmark")} aria-label={saved ? "Remove saved post" : "Save post"} title={saved ? "Saved" : "Save post"}>
          <Bookmark size={17} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

export default function GatherPage() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState(getPosts);
  const identity = getIdentity();
  const [activeType, setActiveType] = useState("all");
  const [sort, setSort] = useState("latest");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const refresh = () => setPosts(getPosts());
    window.addEventListener("storage",refresh);
    window.addEventListener("focus",refresh);
    return () => {
      window.removeEventListener("storage",refresh);
      window.removeEventListener("focus",refresh);
    };
  }, []);

  function score(post) {
    if (sort === "discussed") return count(post,"comments");
    if (sort === "supported") return count(post,"supporters");
    if (sort === "trending") return count(post,"comments") + count(post,"supporters") + count(post,"reactions");
    return 0;
  }
  const keyword = query.trim().toLowerCase();
  const filteredPosts = posts.filter(post =>
    (activeType === "all" || post.postType === activeType) &&
    ([post.title,post.content,post.authorName,post.category,post.problemStatement,post.proposedSolution,
      post.expectedImpact,...post.tags].some(value=>value.toLowerCase().includes(keyword)) ||
     getPublicIdentity(post.createdById ?? post.createdBy, post.createdByType)?.name.toLowerCase().includes(keyword))
  ).sort((a,b)=>score(b)-score(a) || (Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0));

  function interact(post,action,value) {
    try {
      if (action === "bookmark") toggleSaved(post.id,identity);
      else changePost(post.id,identity,action,value);
      setNotice("");
    } catch (error) {
      setNotice(error.message);
    }
    setPosts(getPosts());
  }

  return (
    <div className="gather-shell">
      <div className="gather-shell__content">
    <main className="gather-page">
      <FeatureBanner title="Gather" tagline="Ask. Discuss. Share." image={gatherBanner} tone="gather" />

      <section className="gather-page__intro">
        <div>
          <p>Ask something, share an idea, or help decide what happens next on campus.</p>
        </div>
        <button className="gather-page__create-button" type="button" onClick={() => navigate("/gather/create")}>
          <Plus size={17} aria-hidden="true" /> Create a post
        </button>
      </section>

      <section className="gather-page__controls" aria-label="Search and filter Gather posts">
        <label className="gather-page__search">
          <Search size={17} aria-hidden="true" />
          <input aria-label="Search Gather posts" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search conversations, ideas, polls..." />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search">×</button>}
        </label>
        <label className="gather-page__sort">
          <span>Sort</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="latest">Latest</option>
            <option value="trending">Trending</option>
            <option value="discussed">Most discussed</option>
            {activeType === "pitch" && <option value="supported">Most supported</option>}
          </select>
        </label>
      </section>

      <nav className="gather-page__tabs" aria-label="Post type">
        {Object.entries(typeLabels).map(([key, label]) => (
          <button key={key} type="button" className={`gather-page__tab ${activeType === key ? "is-active" : ""}`} aria-pressed={activeType === key} onClick={() => {setActiveType(key); if (sort === "supported") setSort("latest");}}>
            <PostIcon type={key} /> <span>{label}</span>
            {key !== "all" && <small>{posts.filter((post) => post.postType === key).length}</small>}
          </button>
        ))}
      </nav>

      <section className="gather-page__feed-layout">
        <div className="gather-page__feed">
          <div className="gather-page__feed-heading">
            <div><h2>{activeType === "all" ? "Happening around campus" : `${typeLabels[activeType]}s`}</h2><p>{filteredPosts.length} {filteredPosts.length === 1 ? "post" : "posts"} to explore</p></div>
            <span className="gather-page__live-dot">Community feed</span>
          </div>
          {filteredPosts.length ? filteredPosts.map((post) => (
            <PostCard key={post.id} post={post} user={identity} onAction={interact} />
          )) : (
            <div className="gather-page__empty">
              <div className="gather-page__empty-icon">✳</div>
              <h3>No posts found just yet</h3>
              <p>Try another search or be the first to start this conversation.</p>
              <button className="gather-page__create-button" type="button" onClick={() => navigate("/gather/create")}>Create a post</button>
            </div>
          )}
        </div>

        <aside className="gather-page__side">
          <div className="gather-page__side-card gather-page__pitch-cta">
            <span className="gather-page__side-illustration">✳</span>
            <div className="gather-page__side-kicker">HAVE AN IDEA?</div>
            <h3>Make it more than an idea.</h3>
            <p>Pitch a campus improvement, find supporters, and make it happen together.</p>
            <button type="button" onClick={() => navigate("/gather/create?type=pitch")}>Start a Pitch </button>
          </div>
          <div className="gather-page__side-card">
            <div className="gather-page__side-heading"><h3>How Gather works</h3><span>✦</span></div>
            <div className="gather-page__how-row"><span className="gather-page__how-icon how-discussion">↗</span><div><strong>Discuss</strong><p>Ask questions and share perspectives.</p></div></div>
            <div className="gather-page__how-row"><span className="gather-page__how-icon how-pitch">✳</span><div><strong>Pitch</strong><p>Turn campus ideas into action.</p></div></div>
            <div className="gather-page__how-row"><span className="gather-page__how-icon how-poll">▥</span><div><strong>Poll</strong><p>Make decisions together.</p></div></div>
          </div>
          <div className="gather-page__community-note"><span>♡</span><p><strong>A little reminder</strong><br />Be kind, stay curious, and make space for every voice.</p></div>
        </aside>
      </section>
      {notice && <div className="gather-page__toast" role="status">{notice}</div>}
    </main>
      </div>
    </div>
  );
}
