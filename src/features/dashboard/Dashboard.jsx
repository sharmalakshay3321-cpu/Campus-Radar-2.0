import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Bookmark, CalendarDays, ClipboardList, Flag, MessageCircle, UsersRound } from "lucide-react";
import { getAccountAvatar } from "../profiles/avatars";
import { CREW_CALLS_CHANGE } from "../crew-calls/crewCallStorage";
import { readDashboard } from "./dashboardData";
import campusMascots from "../../assets/dashboard/campus-courtyard.jpg";
import clubsMascot from "../../assets/dashboard/clubs-mascot.webp";
import crewMascot from "../../assets/dashboard/crew-mascot.webp";
import eventsMascot from "../../assets/dashboard/events-mascot.webp";
import gatherMascot from "../../assets/dashboard/gather-mascot.webp";
import "./Dashboard.css";
import "../../components/FeatureBanner.css";

const shortcuts = [
  { name: "Events", path: "/events", create: "Create event", image: eventsMascot, tone: "events", tagline: "Find your next campus moment.", icon: CalendarDays },
  { name: "Gather", path: "/gather", create: "Start a Gather post", image: gatherMascot, tone: "gather", tagline: "Ask. Discuss. Share.", icon: MessageCircle },
  { name: "Crew Calls", path: "/crew-calls", create: "Post a Crew Call", image: crewMascot, tone: "crew", tagline: "Every idea needs a crew.", icon: UsersRound },
  { name: "Clubs", path: "/clubs", image: clubsMascot, tone: "clubs", tagline: "Find your kind of people.", icon: Flag },
];

function PreviewImage({ image, initials }) {
  const [failedImage, setFailedImage] = useState(null);
  const hasImage = typeof image === "string" && image && image !== failedImage;
  if (!hasImage && !initials) return null;

  return (
    <span className="dashboard-thumbnail" aria-hidden="true">
      {hasImage ? <img src={image} alt="" loading="lazy" onError={() => setFailedImage(image)} /> : initials}
    </span>
  );
}

function Preview({ id, title, icon: Icon, tone, items, empty, action, children }) {
  return (
    <section className={`dashboard-preview dashboard-tone--${tone}`} aria-labelledby={id}>
      <header className="dashboard-preview-header">
        <h2 id={id}><span className="dashboard-preview-icon"><Icon size={19} aria-hidden="true" /></span>{title}</h2>
        {action && <Link className="dashboard-preview-action" to={action.to}>{action.label}</Link>}
      </header>
      {items.length ? (
        <ul className="dashboard-preview-list">
          {items.map((item) => {
            const content = (
              <>
                <PreviewImage image={item.image} initials={item.initials} />
                {item.marker && !item.status && <span className="dashboard-marker">{item.marker}</span>}
                <span className="dashboard-row-copy">
                  <strong>{item.title}</strong>
                  {item.detail && <small>{item.detail}</small>}
                  {item.skills?.length > 0 && (
                    <span className="dashboard-skills" aria-label="Required skills">
                      {item.skills.map((skill, index) => <span key={index}>{skill.trim()}</span>)}
                    </span>
                  )}
                  {item.excerpt && <span className="dashboard-excerpt">{item.excerpt}</span>}
                  {item.status && <span className={`dashboard-marker dashboard-status dashboard-status--${item.status}`}>{item.marker}</span>}
                </span>
                
              </>
            );
            return <li key={item.id}>{item.to
              ? <Link className="dashboard-row" to={item.to}>{content}</Link>
              : <div className="dashboard-row">{content}</div>}
            </li>;
          })}
        </ul>
      ) : <p className="dashboard-empty">{empty}</p>}
      {children}
    </section>
  );
}

export default function Dashboard() {
  const account = useOutletContext();
  const isClub = account.userType === "club";
  const [data, setData] = useState(() => readDashboard(account));

  useEffect(() => {
    function refresh() {
      setData(readDashboard(account));
    }
    refresh();
    window.addEventListener(CREW_CALLS_CHANGE, refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener(CREW_CALLS_CHANGE, refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [account]);

  return (
    <main className={`dashboard-page${isClub ? " dashboard-page--club" : ""}`}>
      <section className="dashboard-welcome" aria-labelledby="dashboard-greeting">
        <div className="dashboard-welcome-copy">
          {isClub && <p className="dashboard-role"><img src={getAccountAvatar(account)} alt="" />Club workspace</p>}
          <h1 id="dashboard-greeting">{isClub ? account.name : `Welcome, ${account.name}.`}</h1>
          <p>{isClub ? "See what your club has coming up and who’s waiting to hear from you." : "See what’s happening, find your people, and join in."}</p>
        </div>
        <img className="dashboard-welcome-art" src={campusMascots} alt="" width="2172" height="724" />
      </section>

      <nav className="dashboard-shortcuts" aria-label={isClub ? "Club quick actions" : "Campus shortcuts"}>
        {shortcuts.map((shortcut) => {
          const to = isClub ? (shortcut.create ? `${shortcut.path}/create` : "/profile") : shortcut.path;
          const label = isClub ? shortcut.create || "Club profile" : "Explore";
          const Icon = shortcut.icon;
          return (
            <Link className={`dashboard-shortcut dashboard-tone--${shortcut.tone}`} key={shortcut.name} to={to}>
              <span className="dashboard-shortcut-heading">{shortcut.name}<Icon size={20} aria-hidden="true" /></span>
              <span className="dashboard-shortcut-tagline">{shortcut.tagline}</span>
              <span className="dashboard-shortcut-action">{label}</span>
              <img src={shortcut.image} alt="" />
            </Link>
          );
        })}
      </nav>

      <div className="dashboard-previews">
        <Preview id="dashboard-events" title={isClub ? "Your upcoming events" : "Upcoming events"}
          icon={CalendarDays} tone="events" items={data.events}
          empty={isClub ? "Published upcoming events will appear here." : "There are no upcoming events in the calendar."}
          action={{ to: "/events", label: "All events" }}
        />
        {isClub && <Preview id="dashboard-applications" title="Pending applications"
          icon={ClipboardList} tone="neutral" items={data.updates}
          empty="No Crew Call applications are waiting for review."
        />}
        <Preview id="dashboard-crew" title={isClub ? "Your open Crew Calls" : "Open Crew Calls"}
          icon={UsersRound} tone="crew" items={data.crewCalls}
          empty={isClub ? "Post a Crew Call to find people for your next project." : "There are no open Crew Calls right now."}
          action={{ to: "/crew-calls", label: "All Crew Calls" }}
        />
        <Preview id="dashboard-gather" title={isClub ? "Your Gather posts" : "Recent on Gather"}
          icon={MessageCircle} tone="gather" items={data.posts}
          empty={isClub ? "Start a discussion or poll to hear from campus." : "Recent discussions, pitches, and open polls will appear here."}
          action={{ to: "/gather", label: "All posts" }}
        />
        {!isClub && <>
          <Preview id="dashboard-clubs" title="Discover clubs"
            icon={Flag} tone="clubs" items={data.clubs}
            empty="There are no clubs to preview yet."
            action={{ to: "/clubs", label: "All clubs" }}
          />
          <Preview id="dashboard-activity" title="Your activity" icon={Bookmark} tone="neutral"
            items={data.updates} empty="Your Crew Call applications will appear here."
            action={{ to: "/my-posts", label: "My posts" }}
          >
            <Link className="dashboard-saved-link" to="/saved">Saved items </Link>
          </Preview>
        </>}
      </div>
    </main>
  );
}
