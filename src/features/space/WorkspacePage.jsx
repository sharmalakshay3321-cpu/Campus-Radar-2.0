import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Archive, Bookmark, FileText } from "lucide-react";
import SpacePageLayout from "./SpacePageLayout";
import { changeWorkspaceItem, workspaceItems } from "../profiles/profileStorage";
import { CREW_CALLS_CHANGE, manageCrewCall } from "../crew-calls/crewCallStorage";
import { manageEvent } from "../events/eventStorage";
import { deletePost } from "../gather/gatherStorage";

const pages = {
  posts: { title: "My Posts", subtitle: "Manage what you’ve shared with your campus.", empty: "No active posts yet", icon: FileText },
  saved: { title: "Saved", subtitle: "The events, opportunities and conversations you’ve bookmarked.", empty: "No bookmarks yet", icon: Bookmark },
  archive: { title: "Archive", subtitle: "Archived events and Gather posts stay public. Closed Crew Calls stop accepting applications.", empty: "Your archive is empty", icon: Archive },
};

export default function WorkspacePage({ page }) {
  const account = useOutletContext();
  const [items, setItems] = useState(() => workspaceItems(account, page));
  const [notice, setNotice] = useState("");
  const config = pages[page];
  useEffect(() => {
    const refresh = () => setItems(workspaceItems(account, page));
    refresh();
    const events = ["focus", "storage", CREW_CALLS_CHANGE];
    events.forEach(name => window.addEventListener(name, refresh));
    return () => events.forEach(name => window.removeEventListener(name, refresh));
  }, [account, page]);

  function act(entry, action) {
    const confirmation = { delete: "Permanently delete this post and its associated records?", cancel: "Cancel this event?", close: "Close this listing permanently and reject its pending applications?" };
    if (confirmation[action] && !window.confirm(confirmation[action])) return;
    try {
      if (action === "delete" || action === "cancel") {
        if (entry.type === "event") manageEvent(account, entry.id, action);
        else if (entry.type === "crewCall") manageCrewCall(account, entry.id, action);
        else deletePost(entry.id, { id: account.id, type: account.userType });
      } else changeWorkspaceItem(account, entry, action === "close" ? "archive" : action);
      setItems(workspaceItems(account, page));
      setNotice({ delete: "Post deleted.", cancel: "Event cancelled.", archive: "Moved to Archive.", restore: "Returned to My Posts.", close: "Listing closed.", unsave: "Bookmark removed." }[action]);
    } catch (error) { setNotice(error.message || "Could not save this change. Please try again."); }
  }

  const links = page === "posts" ? [
    ...(account.userType === "club" ? [{ label: "Create Event", to: "/events/create" }] : []),
    { label: "Create Crew Call", to: "/crew-calls/create" }, { label: "Create Gather post", to: "/gather/create" },
  ] : page === "saved" ? [{ label: "Browse Events", to: "/events" }, { label: "Browse Crew Calls", to: "/crew-calls" }, { label: "Browse Gather", to: "/gather" }] :
    [{ label: "Go to My Posts", to: "/my-posts" }];
  return <SpacePageLayout page={page} eyebrow="Your space" title={config.title} subtitle={config.subtitle} items={items}
    onAction={act} notice={notice} onDismissNotice={() => setNotice("")} emptyIcon={config.icon} emptyTitle={config.empty}
    emptyActions={links} />;
}
