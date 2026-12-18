import { createId, getCurrentUser, referenceOwner, referenceTarget, readCollection, writeCollections, getStorageArray, ownsRecord, setStorageArray, STORAGE_KEYS } from "../../utils/storage.js";

export const EVENT_CATEGORIES = [
  "Hackathon",
  "Sports",
  "Cultural",
  "Workshop",
  "Technology",
  "Career",
  "Other",
];

export function eventCategories(event) {
  const categories = Array.isArray(event.categories) && event.categories.length ? event.categories : [event.category];
  return [...new Set(categories.filter((category) => typeof category === "string" && category.trim()).map((category) => category.trim()))];
}

export function readEvents() {
  return getStorageArray(STORAGE_KEYS.EVENTS);
}

export function eventPath(id) {
  return `/events/${encodeURIComponent(id)}`;
}

export function isEventOwner(account, event) {
  return ownsRecord(account, event?.createdById ?? event?.createdBy ?? event?.clubId, "club");
}

export function eventTimeInput(value) {
  const match = String(value ?? "").trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return "";
  let hour = Number(match[1]);
  if (match[3]) {
    if (hour < 1 || hour > 12) return "";
    hour = hour % 12 + (match[3].toUpperCase() === "PM" ? 12 : 0);
  }
  if (hour > 23 || Number(match[2]) > 59) return "";
  return `${String(hour).padStart(2, "0")}:${match[2]}`;
}

export function validEventDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function eventDateTime(event, time = event.time || event.startTime, fallback = "00:00") {
  const date = event.date ?? event.eventDate;
  return validEventDate(date) ? new Date(`${date}T${eventTimeInput(time) || fallback}:00`).getTime() : NaN;
}

export function eventStatus(event, now = Date.now()) {
  const status = String(event.status ?? "").toLowerCase();
  if (event.deleted || event.isDeleted || status === "deleted") return "Deleted";
  if (event.cancelled || event.isCancelled || ["cancelled", "canceled"].includes(status)) return "Cancelled";
  if (event.archived || ["archived", "closed", "inactive"].includes(status)) return "Past";
  const time = event.endTime || event.time || event.startTime;
  const end = eventDateTime(event, time, "23:59");
  return !Number.isFinite(end) ? "Date to be announced" : end < now ? "Past" : "Upcoming";
}

export function eventDateLabel(event, options = { dateStyle: "long" }) {
  const time = eventDateTime(event);
  return Number.isFinite(time) ? new Intl.DateTimeFormat(undefined, options).format(time) : "";
}

export function eventTimeLabel(value) {
  const time = eventTimeInput(value);
  if (!time) return value || "";
  const [hour, minute] = time.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

export function externalEventLink(value) {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value.trim())) return "";
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

export function eventPoster(event) {
  return [event.posterUrl, event.imageUrl, String(event.attachment?.type).startsWith("image/") && event.attachment?.dataUrl]
    .find((value) => typeof value === "string" && value) || "";
}

export function eventSaved(eventId, account) {
  return getStorageArray(STORAGE_KEYS.SAVED_ITEMS).some(item => referenceOwner(item, account) && referenceTarget(item, "event", eventId));
}

export function toggleEventSaved(account, eventId) {
  if (!ownsRecord(getCurrentUser(), account) || !readEvents().some(
    (event) => String(event.id) === String(eventId) && eventStatus(event) !== "Deleted"
  )) throw new Error("The event or session is unavailable.");

  const saved = readCollection(STORAGE_KEYS.SAVED_ITEMS);
  const matches = item => referenceOwner(item, account) && referenceTarget(item, "event", eventId);
  const exists = saved.some(matches);
  const next = exists ? saved.filter((item) => !matches(item)) : [...saved, {
    id: createId("saved"), accountType: account.userType, userId: account.id, itemType: "event", itemId: eventId, savedAt: new Date().toISOString(),
  }];
  setStorageArray(STORAGE_KEYS.SAVED_ITEMS, next);
  return !exists;
}

// Used after form validation and by the original cancellation workflow.
export function saveEvent(account, event, previous) {
  const rows = readCollection(STORAGE_KEYS.EVENTS);
  const old = rows.find(row => String(row?.id) === String(event.id));
  if (!ownsRecord(getCurrentUser(), account) || !isEventOwner(account, old || event) ||
      (previous ? !old || JSON.stringify(old) !== JSON.stringify(previous) : old)) {
    throw Error("The event or account changed. Reopen the event and try again.");
  }
  const updated = old ? rows.map(row => row === old ? event : row) : [...rows, event];
  setStorageArray(STORAGE_KEYS.EVENTS, updated);
}

export function manageEvent(account, id, action) {
  const current = getCurrentUser();
  const events = readEvents();
  const event = events.find((item) => String(item.id) === String(id));
  if (!ownsRecord(current, account) || !isEventOwner(current, event)) throw new Error("Only the organizing club can manage this event.");
  if (action === "cancel") {
    if (eventStatus(event) !== "Upcoming") throw new Error("This event can no longer be cancelled.");
    saveEvent(account, { ...event, status: "cancelled" }, event);
  } else if (action === "delete") {
    const changes = [[STORAGE_KEYS.EVENTS, readCollection(STORAGE_KEYS.EVENTS).filter(item => String(item?.id) !== String(id))]];
    for (const key of [STORAGE_KEYS.SAVED_ITEMS, STORAGE_KEYS.ARCHIVED_ITEMS]) {
      changes.push([key, readCollection(key).filter(ref => !referenceTarget(ref, "event", id))]);
    }
    writeCollections(changes);
  }
}
