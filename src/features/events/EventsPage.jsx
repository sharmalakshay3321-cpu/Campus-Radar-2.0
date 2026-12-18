import FeatureBanner from "../../components/FeatureBanner";
import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Bookmark, CalendarDays, MapPin, Plus, Search } from "lucide-react";
import banner from "../../assets/events-courtyard.jpg";
import { getClubs } from "../clubs/clubUtils";
import EventPoster from "./EventPoster";
import {
  EVENT_CATEGORIES, eventCategories, eventDateLabel, eventDateTime, eventPath, eventSaved,
  eventStatus, eventTimeLabel, readEvents, toggleEventSaved,
} from "./eventStorage";
import "./EventsPage.css";

export default function EventsPage() {
  const account = useOutletContext();
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState([]);
  const [schedule, setSchedule] = useState("All dates");
  const [order, setOrder] = useState("upcoming");
  const [savedOnly, setSavedOnly] = useState(false);
  const [notice, setNotice] = useState("");
  const [, setRefresh] = useState(0);

  useEffect(() => {
    const update = () => setRefresh((value) => value + 1);
    window.addEventListener("storage", update);
    window.addEventListener("focus", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("focus", update);
    };
  }, []);

  const query = search.trim().toLowerCase();
  const clubNames = new Map(getClubs().map((club) => [club.id, club.name]));
  const events = readEvents().map((event) => ({
    event, status: eventStatus(event), saved: eventSaved(event.id, account),
    organizer: clubNames.get(String(event.clubId ?? event.createdById)) || event.organizer,
  })).filter(({ event, status, saved, organizer }) =>
    event.id != null && status !== "Deleted" &&
    (schedule === "All dates" || status === schedule) && (!savedOnly || saved) &&
    (!categories.length || eventCategories(event).some((category) => categories.some((selected) => selected.toLowerCase() === category.toLowerCase()))) &&
    [event.title, event.description, organizer, event.location, eventCategories(event), event.tags].join(" ").toLowerCase().includes(query)
  ).sort((a, b) => {
    const first = eventDateTime(a.event);
    const second = eventDateTime(b.event);
    if (order === "upcoming" && (a.status === "Upcoming") !== (b.status === "Upcoming")) {
      return a.status === "Upcoming" ? -1 : 1;
    }
    if (!Number.isFinite(first)) return Number.isFinite(second) ? 1 : 0;
    if (!Number.isFinite(second)) return -1;
    return order === "latest" || (order === "upcoming" && a.status !== "Upcoming") ? second - first : first - second;
  });

  function toggleSave(event) {
    try {
      const saved = toggleEventSaved(account, event.id);
      setRefresh((value) => value + 1);
      setNotice(saved ? "Event saved." : "Event removed from Saved.");
    } catch {
      setNotice("Unable to update your saved events. Please try again.");
    }
  }

  return (
    <main className="event-surface events-page">
      <FeatureBanner title="Events" tagline="Find your next campus moment." image={banner} tone="events" />
      <header className="events-heading">
        <div>
          <p>Discover events, activities, workshops, competitions and the things worth showing up for.</p>
        </div>
        {account.userType === "club" && <Link className="event-button event-button--primary" to="/events/create"><Plus size={18} aria-hidden="true" /> Create event</Link>}
      </header>

      <section className="events-tools" aria-label="Find events">
        <label className="events-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Search events" placeholder="Search events, clubs or places" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <label>When<select value={schedule} onChange={(e) => setSchedule(e.target.value)}>{["All dates", "Upcoming", "Past", "Cancelled"].map((name) => <option key={name}>{name}</option>)}</select></label>
        <label>Sort by<select value={order} onChange={(e) => setOrder(e.target.value)}><option value="upcoming">Upcoming first</option><option value="latest">Latest date</option><option value="earliest">Earliest date</option></select></label>
        <button className="event-button" type="button" aria-pressed={savedOnly} aria-label="Show saved events" title="Show saved events" onClick={() => setSavedOnly(!savedOnly)}><Bookmark size={17} fill={savedOnly ? "currentColor" : "none"} aria-hidden="true" /></button>
        <fieldset className="event-category-picker events-category-filter">
          <legend>Categories</legend>
          <div className="event-category-options">
            <button className="event-category-chip" type="button" aria-pressed={!categories.length} onClick={() => setCategories([])}>All categories</button>
            {EVENT_CATEGORIES.map((name) => (
              <button className="event-category-chip" type="button" key={name}
                aria-pressed={categories.includes(name)}
                onClick={() => setCategories((selected) =>
                  selected.includes(name) ? selected.filter((item) => item !== name) : [...selected, name])}>
                {name}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      <div className="events-results">
        <span>{events.length} {events.length === 1 ? "event" : "events"}</span>
        <span role="status">{notice}</span>
      </div>
      {events.length ? (
        <div className="events-grid">
          {events.map(({ event, status, saved, organizer }) => (
            <article className="event-card" key={event.id}>
              <EventPoster event={event} fallback />
              <div className="event-card-copy">
                <div className="event-chips">
                  {eventCategories(event).map((name) => <span key={name}>{name}</span>)}
                  <span className={`event-status event-status--${status.toLowerCase().split(" ")[0]}`}>{status}</span>
                </div>
                <h2><Link to={eventPath(event.id)}>{event.title || "Untitled event"}</Link></h2>
                {organizer && <p>{organizer}</p>}
                <ul className="event-card-meta">
                  {eventDateLabel(event) && <li><CalendarDays size={15} aria-hidden="true" />{eventDateLabel(event, { month: "short", day: "numeric", year: "numeric" })}{(event.time || event.startTime) && ` · ${eventTimeLabel(event.time || event.startTime)}`}</li>}
                  {(event.location || event.venue) && <li><MapPin size={15} aria-hidden="true" />{event.location || event.venue}</li>}
                </ul>
                <div className="event-card-actions">
                  <Link className="event-button event-button--primary" to={eventPath(event.id)} aria-label={`View details for ${event.title || "event"}`}>View details </Link>
                  <button className="event-button" type="button" aria-pressed={saved} aria-label={`${saved ? "Unsave" : "Save"} ${event.title || "event"}`} onClick={() => toggleSave(event)}><Bookmark size={17} fill={saved ? "currentColor" : "none"} aria-hidden="true" /></button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : <section className="event-panel"><h2>No matching events</h2><p>{savedOnly ? "Bookmarked events appear here." : "Try another search, category, or date filter."}</p><button className="event-button" type="button" onClick={() => { setSearch(""); setCategories([]); setSchedule("All dates"); setSavedOnly(false); }}>Reset filters</button></section>}
    </main>
  );
}
