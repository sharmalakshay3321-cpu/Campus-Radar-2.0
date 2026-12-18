import clubsCover from "../../assets/clubs-courtyard.jpg";
import BackLink from "../../components/BackLink";
import { useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { ownsRecord } from "../../utils/storage";
import { eventDateLabel, eventPath, eventStatus, readEvents } from "../events/eventStorage";
import IdentityImage from "../profiles/IdentityImage";
import { getPublicActivity } from "../profiles/publicActivity";
import { clubPath, getClub } from "./clubUtils";
import "./ClubPage.css";
import "./Clubdetailspage.css";

const TABS = ["Overview", "Events", "Crew Calls", "Gather"];

export default function ClubDetailsPage() {
  const { clubId } = useParams();
  const account = useOutletContext();
  const club = getClub(clubId);
  if (!club) {
    return <main className="club-space"><section className="club-panel"><h1>Club not found</h1><p>This club is unavailable.</p><BackLink to="/clubs">Back to Clubs</BackLink></section></main>;
  }
  return <ClubProfile key={club.id} club={club} owner={ownsRecord(account, club.id, "club")} />;
}

function ClubProfile({ club, owner }) {
  const [tab, setTab] = useState("Overview");
  const [coverFailed, setCoverFailed] = useState("");
  const events = readEvents().filter((event) => event.id != null &&
    String(event.clubId ?? event.createdById) === club.id && eventStatus(event) !== "Deleted" &&
    !event.archived && !["archived", "private", "draft"].includes(String(event.status ?? "").toLowerCase()))
    .map((event) => ({
      id: event.id, title: event.title || "Event",
      meta: [eventStatus(event), eventDateLabel(event)].filter(Boolean).join(" · "),
      upcoming: eventStatus(event) === "Upcoming",
      summary: event.location || event.venue,
      to: eventPath(event.id),
    }));
  const upcoming = events.filter((event) => event.upcoming).slice(0, 2);
  const { crew, gather } = getPublicActivity({ id: club.id, userType: "club" });
  const contacts = [["Website", club.website], ["Instagram", club.instagram], ["LinkedIn", club.linkedin]].filter(([, url]) => url);
  const rows = { Events: events, "Crew Calls": crew, Gather: gather }[tab];

  return (
    <main className="club-space club-profile">
      <BackLink to="/clubs">Back to Clubs</BackLink>
      <header className="club-profile-head">
        <div className="club-profile-cover">
          <img src={club.coverUrl && club.coverUrl !== coverFailed ? club.coverUrl : clubsCover} alt="" onError={() => setCoverFailed(club.coverUrl)} />
        </div>
        <div className="club-profile-identity">
          <IdentityImage className="club-identity-mark" name={club.name} source={club.logoUrl} fallback={club.short} />
          <div>
            {club.category && <span className="club-category">{club.category}</span>}
            <h1>{club.name}</h1>
            {(club.tagline || club.description) && <p>{club.tagline || club.description}</p>}
          </div>
          <button className="club-button club-button--primary club-profile-recruitment" type="button" onClick={() => setTab("Crew Calls")}>View Crew Calls</button>
        </div>
        {owner && <div className="club-actions">
          <Link className="club-button club-button--primary" to={clubPath(club.id) + "/edit"}>Edit club profile</Link>
          <Link className="club-button" to="/events/create">Create event</Link>
          <Link className="club-button" to="/crew-calls/create">Post a Crew Call</Link>
          <Link className="club-button" to="/gather/create">Start a Gather post</Link>
        </div>}
      </header>

      <nav className="club-tabs" aria-label="Club profile sections">
        {TABS.map((item) => <button type="button" key={item} aria-pressed={tab === item} aria-controls="club-profile-section" onClick={() => setTab(item)}>{item}</button>)}
      </nav>
      <div id="club-profile-section">
        {tab === "Overview" ? (
          <div className="club-overview">
            <div className="club-overview-main">
              {club.description && <section className="club-panel"><h2>About the club</h2><p className="club-about">{club.description}</p>
                {club.activities.length > 0 && <><h3>Activities</h3><ul>{club.activities.map((activity, index) => <li key={index}>{activity}</li>)}</ul></>}
              </section>}
              {upcoming.length > 0 && <section className="club-panel"><h2>Upcoming events</h2><ul className="club-records">
                {upcoming.map((row) => <li key={row.id}><Link to={row.to}><strong>{row.title}</strong></Link>{row.meta && <small>{row.meta}</small>}</li>)}
              </ul></section>}
            </div>
            <section className="club-panel club-info-panel">
              <h2>Club information</h2>
              {club.category && <p><strong>Category</strong><br />{club.category}</p>}
              {club.contactEmail && <p><a href={`mailto:${club.contactEmail}`}>{club.contactEmail}</a></p>}
              {contacts.length > 0 && <ul className="club-contact-list">
                {contacts.map(([label, url]) => <li key={label}><a href={url} target="_blank" rel="noopener noreferrer">{label} </a></li>)}
              </ul>}
              {!crew.length && <p>No open Crew Calls right now.</p>}
            </section>
          </div>
        ) : (
          <section className="club-panel">
            <h2>{tab}</h2>
            {rows.length ? <ul className="club-records">
              {rows.map((row) => <li key={row.id}><Link to={row.to}><strong>{row.title}</strong></Link>
                {row.meta && <small>{row.meta}</small>}{row.summary && <p>{row.summary}</p>}
              </li>)}
            </ul> : <p>{tab === "Crew Calls" ? "No open Crew Calls from this club." : tab === "Gather" ? "No public Gather posts from this club yet." : "No public events from this club yet."}</p>}
          </section>
        )}
      </div>
    </main>
  );
}
