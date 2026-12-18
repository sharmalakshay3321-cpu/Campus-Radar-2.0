import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Bookmark } from "lucide-react";
import { readCollection, referenceOwner, referenceTarget, getCrewCallId, getCurrentUser, getStorageArray, ownsRecord, setStorageArray, STORAGE_KEYS } from "../../utils/storage";
import "./CrewCallsPage.css";
import { isCrewOpen } from "./crewCallStorage";

export default function CrewBookmark({ callId }) {
  const account = useOutletContext();
  const matches = item => referenceOwner(item, account) && referenceTarget(item, "crewCall", callId);
  const [saved, setSaved] = useState(() => getStorageArray(STORAGE_KEYS.SAVED_ITEMS).some(matches));
  const [error, setError] = useState("");

  useEffect(() => {
    function refresh() {
      setSaved(getStorageArray(STORAGE_KEYS.SAVED_ITEMS).some(item =>
        referenceOwner(item, account) && referenceTarget(item, "crewCall", callId)));
    }
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [account, callId]);

  function toggle() {
    const current = getCurrentUser();
    if (!ownsRecord(current, account)) return;
    try {
      const items = readCollection(STORAGE_KEYS.SAVED_ITEMS);
      const exists = items.some(matches);
      const call = getStorageArray(STORAGE_KEYS.CREW_CALLS).find((item) => String(getCrewCallId(item)) === String(callId));
      if (!exists && !isCrewOpen(call)) throw new Error("This listing is closed.");
      const next = exists ? items.filter((item) => !matches(item)) : [...items, {
        accountId: account.id, accountType: account.userType, featureType: "crewCall", recordId: callId, savedAt: new Date().toISOString(),
      }];
      setStorageArray(STORAGE_KEYS.SAVED_ITEMS, next);
      setSaved(!exists);
      setError("");
    } catch {
      setError("Could not update Saved.");
    }
  }

  const label = saved ? "Unsave Crew Call" : "Save Crew Call";
  return <span>
    <button type="button" className="crew-bookmark" aria-label={label} title={label}
      aria-pressed={saved} onClick={toggle}>
      <Bookmark size={17} aria-hidden="true" fill={saved ? "currentColor" : "none"} />
    </button>
    {error && <span role="alert">{error}</span>}
  </span>;
}
