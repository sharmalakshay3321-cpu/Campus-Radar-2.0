import { getCrewCallId, getCurrentUser, getStorageArray, ownsRecord, readCollection, recipientMatches, setStorageArray, STORAGE_KEYS } from "../../utils/storage";
import { applicationId, applicationCallId, myApplication, ownsCrewCall } from "../crew-calls/crewCallStorage";
import { eventPath, eventStatus, readEvents } from "../events/eventStorage";
import { findPost } from "../gather/gatherStorage";

export function setNotificationRead(account, id, read) {
  if (!ownsRecord(getCurrentUser(), account)) throw Error("Your account changed. Reload the inbox.");
  const rows = readCollection(STORAGE_KEYS.NOTIFICATIONS);
  const matches = row => recipientMatches(row, account) && (id == null || row.id === id);
  if (id != null && !rows.some(matches)) throw Error("This notification is unavailable.");
  if (rows.some(row => matches(row) && (row.read === true) !== read)) {
    setStorageArray(STORAGE_KEYS.NOTIFICATIONS, rows.map(row => matches(row) ? {...row, read} : row));
  }
}

export function destination(item, account) {
  if (!recipientMatches(item, account) || typeof item.to !== "string") return null;
  const calls = getStorageArray(STORAGE_KEYS.CREW_CALLS).filter(call => !call.deleted && !call.isDeleted && !call.deletedAt && call.status !== "deleted");
  if (item.to === "/crew-calls/my-applications") {
    const application = getStorageArray(STORAGE_KEYS.APPLICATIONS).find(a => myApplication(a, account) &&
      (item.applicationId != null ? String(applicationId(a)) === String(item.applicationId) :
        ["accepted","rejected"].some(kind => item.id === `crew-${applicationId(a)}-${kind}`)));
    return application && calls.some(c => String(getCrewCallId(c)) === applicationCallId(application)) ? item.to : null;
  }
  const match = /^\/(events|gather|crew-calls)\/([^/?#]+)(\/applications)?$/.exec(item.to);
  if (!match) return null;
  let id;
  try { id = decodeURIComponent(match[2]); } catch { return null; }
  if (!id || /[\\/?#]/.test(id) || [".","..","create"].includes(id)) return null;
  if (match[1] === "crew-calls" && match[3]) {
    const call = calls.find(c => String(getCrewCallId(c)) === id);
    return call && ownsCrewCall(account, call) ? `/crew-calls/${encodeURIComponent(id)}/applications` : null;
  }
  if (match[3]) return null;
  if (match[1] === "events" && readEvents().some(e => String(e.id) === id && eventStatus(e) !== "Deleted")) return eventPath(id);
  if (match[1] === "gather" && findPost(id)) return `/gather/${encodeURIComponent(id)}`;
  return null;
}
