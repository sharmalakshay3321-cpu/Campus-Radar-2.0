import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bookmark,
  CalendarDays,
  Users,
  MessageCircle,

  Search,
} from "lucide-react";

import { eventStatus, eventPoster, eventDateLabel } from "../events/eventStorage";
import { applicationCallId, remainingOpenings } from "../crew-calls/crewCallStorage";
import { getPublicIdentity } from "../profiles/avatars";
import { getCrewCallOwner, getCrewCallOwnerType, getAccountId, getStorageArray, STORAGE_KEYS } from "../../utils/storage";
import { closed, countLabel, stages } from "../gather/gatherStorage";
import { CONTENT_TYPES } from "../profiles/profileStorage";
import "./SpacePageLayout.css";

const TYPE_FILTERS = [
  { id: "all", label: "All" },
  { id: "event", label: "Events" },
  { id: "crewCall", label: "Crew Calls" },
  { id: "gatherPost", label: "Gather" },
];

const ITEM_ROUTES = {
  event: (id) => `/events/${id}`,
  crewCall: (id) => `/crew-calls/${id}`,
  gatherPost: (id) => `/gather/${id}`,
};

function TypeBadge({ type }) {
  const label = CONTENT_TYPES[type]?.label || "Activity";
  const Icon =
    type === "event"
      ? CalendarDays
      : type === "crewCall"
        ? Users
        : MessageCircle;

  return (
    <span className={`space-type-badge space-type-badge--${type}`}>
      <Icon size={14} strokeWidth={2} />
      {label}
    </span>
  );
}

function getItemFields(entry) {
  const item = entry.data;
  const title = item.title || item.teamName || item.name || item.eventName || "Untitled post";
  const description = item.content || item.summary || item.description || item.about || "";
  const owner = entry.type === "crewCall" ? getCrewCallOwner(item) : item.createdById ?? item.createdBy ?? item.clubId;
  const role = entry.type === "crewCall" ? getCrewCallOwnerType(item) : entry.type === "event" ? "club" : item.createdByType;
  const author = getPublicIdentity(typeof owner === "object" ? getAccountId(owner) : owner, role)?.name ||
    item.authorName || item.posterName || item.organizer || "";
  const tags = [item.tags, item.requiredSkills, item.categories ?? item.category].flat().filter(value => typeof value === "string");
  const route = ITEM_ROUTES[entry.type](encodeURIComponent(entry.id));
  let status, meta;
  if (entry.type === "event") {
    status = eventStatus(item);
    meta = [eventDateLabel(item), item.location || item.venue];
  } else if (entry.type === "crewCall") {
    const applications = getStorageArray(STORAGE_KEYS.APPLICATIONS);
    const pending = applications.filter(a => applicationCallId(a) === String(entry.id) && a.status === "pending").length;
    status = entry.closed ? "Closed" : "Open";
    const remaining = remainingOpenings(item, applications);
    meta = [!entry.closed && Number.isFinite(remaining) ? remaining + (remaining === 1 ? " opening" : " openings") : "", ...tags.slice(0,3)];
    if (entry.owned && pending) meta.push(pending + " awaiting review");
  } else {
    status = item.postType === "pitch" ? stages[item.status] : item.postType === "poll" ? (closed(item) ? "Closed" : "Open") : "";
    meta = [item.category, countLabel(item, "comments")];
  }
  return { title, description, author, tags, status, meta: meta.filter(v => typeof v === "string" && v).join(" · "), route };
}

export default function SpacePageLayout({
  eyebrow,
  title,
  subtitle,
  items,
  page,
  onAction,
  notice,
  onDismissNotice,
  emptyIcon: EmptyIcon,
  emptyTitle,
  emptyMessage,
  emptyActions = [],
}) {
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchText, setSearchText] = useState("");

  const counts = useMemo(() => {
    const map = { all: items.length, event: 0, crewCall: 0, gatherPost: 0 };
    items.forEach((entry) => {
      if (map[entry.type] !== undefined) {
        map[entry.type] += 1;
      }
    });
    return map;
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return items.filter((entry) => {
      if (activeFilter !== "all" && entry.type !== activeFilter) {
        return false;
      }
      if (!query) return true;

      const { title: itemTitle, description, author, tags, meta } = getItemFields(entry);
      return (
        itemTitle.toLowerCase().includes(query) ||
        description.toLowerCase().includes(query) ||
        [author, ...tags, meta].some(value => String(value).toLowerCase().includes(query))
      );
    });
  }, [items, activeFilter, searchText]);

  return (
    <div className="space-layout">

      <main className="space-page">
        <div className="space-container">
          <header className="space-header">
            <div>
              <span className="space-eyebrow">{eyebrow}</span>
              <h1>{title}</h1>
              <p className="space-subtitle">{subtitle}</p>
              {page === "posts" && items.length > 0 && <div className="space-create-links">{emptyActions.map(cta =>
                <Link className="space-action-btn" key={cta.to} to={cta.to}>{cta.label}</Link>)}</div>}
            </div>

            <div className="space-header-right">
              <span className="space-count-pill">
                {items.length} {items.length === 1 ? "item" : "items"}
              </span>
            </div>
          </header>

          {notice && (
            <div className="space-notice" role="status">
              <span>{notice}</span>
              <button
                type="button"
                onClick={onDismissNotice}
                aria-label="Dismiss message"
              >
                ×
              </button>
            </div>
          )}

          <section className="space-controls" aria-label="Filter and search">
            <div className="space-tabs" role="group" aria-label="Post types">
              {TYPE_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={activeFilter === filter.id}
                  className={
                    activeFilter === filter.id
                      ? "space-tab space-tab-active"
                      : "space-tab"
                  }
                  onClick={() => setActiveFilter(filter.id)}
                >
                  <span>{filter.label}</span>
                  <span className="space-tab-count">{counts[filter.id]}</span>
                </button>
              ))}
            </div>

            <label className="space-search">
              <Search className="space-search-icon" size={16} />
              <input
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder={`Search ${title.toLowerCase()}...`}
                aria-label={`Search ${title}`}
              />
            </label>
          </section>

          {filteredItems.length > 0 ? (
            <div className="space-grid">
              {filteredItems.map((entry, index) => {
                const { title: itemTitle, description, author, status, meta, route } = getItemFields(entry);
                const crew = entry.type === "crewCall";
                const poster = entry.type === "event" && eventPoster(entry.data);
                return (
                  <article className="space-card" key={`${entry.type}-${entry.id ?? index}`}>
                    <div className="space-card-body">
                      <div className="space-card-top"><TypeBadge type={entry.type} />
                        {status && <span className="space-state" data-state={status}>{status}</span>}
                      </div>
                      {poster && <img className="space-poster" src={poster} alt="" onError={e => { e.currentTarget.hidden = true; }} />}
                      {entry.type === "gatherPost" && <small className="space-subtype">{entry.data.postType}</small>}
                      <h3>{itemTitle}</h3>
                      {author && <p className="space-author">{author}</p>}
                      {description && <p className="space-card-desc">{description}</p>}
                      {meta && <p className="space-card-meta">{meta}</p>}
                      {Number.isFinite(Date.parse(entry.date)) && <small className="space-card-date">{entry.dateLabel} {new Date(entry.date).toLocaleDateString(undefined, {dateStyle:"medium"})}</small>}
                    </div>
                    <div className="space-card-footer">
                      {(!entry.closed || page === "archive") && <Link className="space-view-link" to={route}>View details</Link>}
                      {page !== "saved" && <>
                        <Link className="space-action-btn" to={route + "/edit"}>Edit</Link>
                        {crew && <Link className="space-action-btn" to={route + "/applications"}>View applicants</Link>}
                        {entry.type === "event" && status === "Upcoming" && <button className="space-action-btn" onClick={() => onAction(entry,"cancel")}>Cancel event</button>}
                        <button className="space-action-btn space-delete" onClick={() => onAction(entry,"delete")}>Delete</button>
                      </>}
                      {page === "posts" && <button className="space-action-btn" onClick={() => onAction(entry,crew ? "close" : "archive")}>{crew ? "Close listing" : "Move to Archive"}</button>}
                      {page === "archive" && !crew && <button className="space-action-btn" onClick={() => onAction(entry,"restore")}>Return to My Posts</button>}
                      {page === "saved" && <button className="space-action-btn" aria-label="Remove bookmark" title="Remove bookmark" onClick={() => onAction(entry,"unsave")}><Bookmark size={18} fill="currentColor" aria-hidden="true" /></button>}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="space-empty">
              {EmptyIcon && (
                <div className="space-empty-icon">
                  <EmptyIcon size={26} strokeWidth={1.8} />
                </div>
              )}
              <h2>
                {items.length > 0 ? "No matching items" : emptyTitle}
              </h2>
              <p>
                {items.length > 0
                  ? "Try clearing your search or switching to another category filter."
                  : emptyMessage}
              </p>

              {items.length > 0 && <button className="space-action-btn" onClick={() => {setSearchText(""); setActiveFilter("all");}}>Clear filters</button>}
              {items.length === 0 && emptyActions.length > 0 && (
                <div className="space-empty-actions">
                  {emptyActions.map((cta) => (
                    <Link
                      key={cta.to}
                      to={cta.to}
                      className={
                        cta.secondary
                          ? "space-cta-link space-cta-link--secondary"
                          : "space-cta-link"
                      }
                    >
                      {cta.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
