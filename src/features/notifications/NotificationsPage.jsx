import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { Bell, CalendarDays, MessageCircle, Users } from "lucide-react";
import { getCurrentUser, getStorageArray, NOTIFICATIONS_CHANGE, recipientMatches, STORAGE_KEYS } from "../../utils/storage";
import { destination, setNotificationRead } from "./notificationData";
import "../space/SpacePageLayout.css";
import "../../components/FeatureBanner.css";
import "./NotificationsPage.css";

export default function NotificationsPage() {
  const account = useOutletContext();
  const navigate = useNavigate();
  const [items, setItems] = useState(() => getStorageArray(STORAGE_KEYS.NOTIFICATIONS));
  const [error, setError] = useState("");
  const [onlyUnread, setOnlyUnread] = useState(false);
  const entries = items.filter(item => recipientMatches(item, account))
    .sort((a,b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
  const unread = entries.filter(item => item.read !== true);
  const visible = onlyUnread ? unread : entries;

  useEffect(() => {
    const refresh = () => setItems(getStorageArray(STORAGE_KEYS.NOTIFICATIONS));
    refresh();
    const events = [NOTIFICATIONS_CHANGE, "storage", "focus"];
    events.forEach(name => window.addEventListener(name, refresh));
    return () => events.forEach(name => window.removeEventListener(name, refresh));
  }, []);

  function update(id, read, open = false) {
    try {
      setNotificationRead(account, id, read);
      setError("");
      if (open) {
        const current = getStorageArray(STORAGE_KEYS.NOTIFICATIONS).find(row => row.id === id && recipientMatches(row, account));
        const to = current && destination(current, getCurrentUser());
        if (to) navigate(to);
        else setError("This content is no longer available.");
      }
    } catch { setError("Could not update this notification. Refresh the inbox and try again."); return; }
    setItems(getStorageArray(STORAGE_KEYS.NOTIFICATIONS));
  }

  return <main className="space-page inbox"><div className="space-container">
    <header className="space-header"><div><span className="inbox-heading-icon"><Bell size={24} aria-hidden="true" /></span><span className="space-eyebrow">Your space</span><h1>Notifications</h1>
      <p className="space-subtitle">Updates from Crew Calls and Gather conversations.</p></div>
      <span className="space-count-pill" aria-live="polite">{unread.length} unread</span></header>
    {error && <p role="alert">{error}</p>}
    <div className="space-controls"><div className="space-tabs" aria-label="Notification filter" role="group">
      {["All","Unread"].map((value,i) => <button key={value} className={`space-tab ${onlyUnread === Boolean(i) ? "space-tab-active" : ""}`}
        aria-pressed={onlyUnread === Boolean(i)} onClick={() => setOnlyUnread(Boolean(i))}>{value}</button>)}</div>
      {!!unread.length && <button className="space-action-btn" onClick={() => update(null,true)}>Mark all as read</button>}
    </div>
    {!visible.length ? <section className="space-empty"><Bell size={26} aria-hidden="true" /><h2>{onlyUnread ? "You’re all caught up" : "No notifications yet"}</h2><p>{onlyUnread ? "Switch to All to revisit your updates." : "Updates from your campus activity will appear here."}</p></section> :
      <ul className="inbox-list">{visible.map(item => {
        const to = destination(item, account);
        const feature = typeof item.to === "string" ? item.to.split("/")[1] : "";
        const known = ["events", "gather", "crew-calls"].includes(feature);
        const Icon = known ? { events: CalendarDays, gather: MessageCircle, "crew-calls": Users }[feature] : Bell;
        return <li key={item.id} className={item.read === true ? "" : "inbox-unread"}>
          <span className={`inbox-icon inbox-${Icon === Bell ? "notice" : feature}`}><Icon size={20} /></span>
          <div className="inbox-body"><small>{known ? {events:"Events",gather:"Gather","crew-calls":"Crew Calls"}[feature] : "Campus Radar"}{item.read !== true && " · Unread"}</small>
            <p>{item.text}</p>{Number.isFinite(Date.parse(item.createdAt)) && <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})}</time>}
            <div>{to ? <Link className="space-view-link" to={to} onClick={e => {e.preventDefault(); update(item.id,true,true);}}>View update</Link> :
              <small>Content unavailable</small>}</div></div>
          <button className="space-action-btn" onClick={() => update(item.id,item.read !== true)}>Mark as {item.read === true ? "unread" : "read"}</button>
        </li>;
      })}</ul>}
  </div></main>;
}
