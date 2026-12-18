import { useEffect, useState } from "react";
import { CREW_CALLS_CHANGE, reconcileCrewCalls } from "./crewCallStorage";

// Refresh open pages after a Crew action or a change in another tab.
export default function useCrewCalls() {
  const [data, setData] = useState({ calls: [], applications: [], loading: true });
  useEffect(() => {
    function refresh() {
      try {
        const { calls, applications } = reconcileCrewCalls();
        setData({ applications, calls: calls.filter(call => !call.deleted && !call.isDeleted && !call.deletedAt &&
          ["active", "archived"].includes(call.status)) });
      } catch {
        setData({ calls: [], applications: [], error: "Crew Calls could not read or save your browser data." });
      }
    }
    refresh();
    const events = ["focus", "storage", CREW_CALLS_CHANGE];
    events.forEach(event => window.addEventListener(event, refresh));
    return () => events.forEach(event => window.removeEventListener(event, refresh));
  }, []);
  return data;
}
