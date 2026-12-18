import BackLink from "../../components/BackLink";
import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { Bookmark, CalendarDays, Clock, Link2, MapPin } from "lucide-react";
import { getClub } from "../clubs/clubUtils";
import { getAccountId } from "../../utils/storage";
import EventPoster from "./EventPoster";
import {
  eventCategories, eventDateLabel, eventDateTime, eventPath, eventSaved, eventStatus, eventTimeLabel,
  externalEventLink, isEventOwner, manageEvent, readEvents, toggleEventSaved,
} from "./eventStorage";
import "./EventsPage.css";
import "./EventDetail.css";

export default function EventDetailsPage() {
  const account = useOutletContext();
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [notice, setNotice] = useState("");
  const [manualShare, setManualShare] = useState(false);
  const [failedLogo, setFailedLogo] = useState("");
  const [, setRefresh] = useState(0);

  useEffect(() => {
    const refresh = () => setRefresh((value) => value + 1);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const events = readEvents();
  const event = events.find((record) => String(record.id) === eventId);
  if (!event || eventStatus(event) === "Deleted") {
    return <main className="event-surface"><div className="event-panel"><p className="event-kicker">Event not found</p><h1>This event isn't available.</h1><Link className="event-button" to="/events">Explore events</Link></div></main>;
  }

  const status = eventStatus(event);
  const owner = isEventOwner(account, event);
  const saved = eventSaved(eventId, account);
  const clubId = event.clubId ?? event.createdById ?? getAccountId(event.createdBy) ?? event.createdBy;
  const registration = status === "Upcoming" ? externalEventLink(event.registrationLink) : "";
  const registered = getClub(clubId);
  const organizerName = registered?.name || event.organizer;
  const organizerPath = registered && `/clubs/${encodeURIComponent(registered.id)}`;
  const tags = Array.isArray(event.tags) ? event.tags : typeof event.tags === "string" ? event.tags.split(",") : [];
  const attachment = typeof event.attachment?.dataUrl === "string" && event.attachment.dataUrl.startsWith("data:") &&
    !String(event.attachment.type).startsWith("image/") ? event.attachment : null;
  const details = [
    ["Date", eventDateLabel(event), CalendarDays],
    ["Time", [eventTimeLabel(event.time || event.startTime), eventTimeLabel(event.endTime)].filter(Boolean).join(" – "), Clock],
    ["Venue", event.location || event.venue, MapPin],
    ["Capacity", event.capacity],
    ["Registration deadline", event.registrationDeadline],
  ].filter(([, value]) => value);
  const related = events.filter((record) => record.id != null && String(record.id) !== eventId &&
    eventStatus(record) === "Upcoming" && (eventCategories(record).some((name) => eventCategories(event).includes(name)) ||
      (clubId != null && String(record.clubId ?? record.createdById) === String(clubId))))
    .sort((a, b) => eventDateTime(a) - eventDateTime(b)).slice(0, 3);

  function toggleSave() {
    try {
      setNotice(toggleEventSaved(account, eventId) ? "Event saved." : "Event removed from Saved.");
    } catch {
      setNotice("Unable to update your saved events.");
    }
  }

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setNotice("Event link copied.");
    } catch {
      setManualShare(true);
    }
  }

  function manage(action) {
    if (!window.confirm(action === "cancel" ? "Cancel this event? It will remain visible as cancelled." : "Permanently delete this event?")) return;
    try {
      manageEvent(account, eventId, action);
      if (action === "delete") navigate("/events", { replace: true });
      else setNotice("Event cancelled.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  return (
    <main className="event-surface event-detail">
      <BackLink to="/events">Back to Events</BackLink>
      <header className="event-detail-heading">
        <div className="event-chips">
          {eventCategories(event).map((name) => <span key={name}>{name}</span>)}
          <span className={`event-status event-status--${status.toLowerCase().split(" ")[0]}`}>{status}</span>
        </div>
        <h1>{event.title || "Untitled event"}</h1>
        {organizerName && (
          <div className="event-organizer">
            <span className="event-organizer-mark" aria-hidden="true">
              {typeof registered?.logoUrl === "string" && registered.logoUrl && failedLogo !== registered.logoUrl
                ? <img src={registered.logoUrl} alt="" onError={() => setFailedLogo(registered.logoUrl)} />
                : organizerName.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}
            </span>
            <span>
              <small>Organized by</small>
              {organizerPath
                ? <Link to={organizerPath}>{organizerName} </Link>
                : <strong>{organizerName}</strong>}
            </span>
          </div>
        )}
      </header>

      <div className="event-detail-grid">
        <div className="event-detail-story">
          <EventPoster key={eventId} event={event} enlarge />
          {(event.description || event.remarks || event.contactInfo || tags.length > 0 || attachment) && (
            <section className="event-panel event-story-panel">
              {event.description && <><h2>About this event</h2><p>{event.description}</p></>}
              {event.remarks && <><h2>Additional information</h2><p>{event.remarks}</p></>}
              {event.contactInfo && <><h2>Event contact</h2><p>{event.contactInfo}</p></>}
              {attachment && <a className="event-button" href={attachment.dataUrl} download={attachment.name || "event-attachment"}>Download {attachment.name || "attachment"}</a>}
              {tags.length > 0 && <div className="event-chips">{tags.map((tag, index) => <span key={index}>{tag}</span>)}</div>}
            </section>
          )}
        </div>

        <aside className="event-panel event-detail-info">
          <h2>Event information</h2>
          {registration && (
            <a className="event-button event-button--primary event-register" href={registration} target="_blank" rel="noopener noreferrer">
              Register for event 
            </a>
          )}
          {details.length > 0 && <dl>{details.map(([label, value, Icon]) => (
            <div key={label}>
              <dt>{Icon && <Icon size={15} aria-hidden="true" />}{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}</dl>}
          <div className="event-detail-actions">
            <button className="event-button" type="button" aria-pressed={saved} aria-label={saved ? "Unsave event" : "Save event"} title={saved ? "Unsave event" : "Save event"} onClick={toggleSave}><Bookmark size={18} fill={saved ? "currentColor" : "none"} aria-hidden="true" /></button>
            <button className="event-button" type="button" onClick={share}><Link2 size={16} aria-hidden="true" /> Share link</button>
          </div>
          {manualShare && <label className="event-share-field">Copy event link<input readOnly value={window.location.href} onFocus={(e) => e.target.select()} /></label>}
          {owner && <div className="event-management"><h3>Manage event</h3><Link className="event-button" to={`${eventPath(eventId)}/edit`}>Edit event</Link>{status === "Upcoming" && <button className="event-button" type="button" onClick={() => manage("cancel")}>Cancel event</button>}<button className="event-button event-button--danger" type="button" onClick={() => manage("delete")}>Delete event</button></div>}
          {notice && <p role="status">{notice}</p>}
        </aside>
      </div>

      {related.length > 0 && <section className="event-panel event-related"><h2>Related upcoming events</h2><ul>{related.map((record) => <li key={record.id}><Link to={eventPath(record.id)}>{record.title || "Untitled event"} </Link><span>{eventDateLabel(record)}</span></li>)}</ul></section>}
    </main>
  );
}
