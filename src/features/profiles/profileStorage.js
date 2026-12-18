import { eventStatus, isEventOwner, readEvents } from "../events/eventStorage.js";
import { getPosts, isOwner } from "../gather/gatherStorage.js";
import { isCrewOpen, manageCrewCall } from "../crew-calls/crewCallStorage.js";
import {
  getCurrentUser, getStorageArray, ownsRecord, setCurrentUser, setStorageArray, STORAGE_KEYS,
  readCollection, referenceOwner, referenceTarget, getCrewCallId, getCrewCallOwner, getCrewCallOwnerType,
} from "../../utils/storage.js";

export { getCurrentUser };

const CONTENT_TYPES = {
  event: { key: STORAGE_KEYS.EVENTS, label: "Event" },
  crewCall: { key: STORAGE_KEYS.CREW_CALLS, label: "Crew Call" },
  gatherPost: { key: STORAGE_KEYS.GATHER_POSTS, label: "Gather" },
};

export function toList(value) {
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

export function normalizeProfile(user = {}) {
  return {
    ...user,
    id: user.id ?? "",
    userType: user.userType ?? "student",
    name: user.name ?? "",
    email: user.email ?? "",
    bio: user.bio ?? "",
    course: user.course ?? "",
    branch: user.branch ?? "",
    year: user.year ?? "",
    semester: user.semester ?? "",
    skills: toList(user.skills),
    interests: toList(user.interests),
    avatarId: user.avatarId ?? "",
  };
}

export function saveCurrentUser(profile, expectedAccount) {
  const user = getCurrentUser();
  if (!ownsRecord(user, expectedAccount)) return false;

  const changes = user.userType === "club"
    ? {
      name: profile.name, clubName: profile.name,
      ...(user.organizationName !== undefined ? { organizationName: profile.name } : {}),
      category: profile.category, description: profile.description,
      about: profile.description ? [profile.description] : [],
      logoUrl: profile.logoUrl, coverUrl: profile.coverUrl, contactEmail: profile.contactEmail,
      website: profile.website, instagram: profile.instagram, linkedin: profile.linkedin,
    }
    : {
      name: profile.name, bio: profile.bio, course: profile.course, branch: profile.branch,
      year: profile.year, semester: profile.semester, skills: profile.skills,
      interests: profile.interests, avatarId: profile.avatarId, linkedin: profile.linkedin, website: profile.website,
    };
  const key = user.userType === "club" ? STORAGE_KEYS.CLUBS : STORAGE_KEYS.USERS;
  const records = getStorageArray(key);
  const index = records.findIndex((record) => ownsRecord(user, record, user.userType));
  if (index < 0) return false;

  const next = [...records];
  const previous = next[index];
  const aliases = user.userType === "club" && previous.organizationName !== undefined ? { organizationName: changes.name } : {};
  next[index] = { ...previous, ...changes, ...aliases };
  try {
    setStorageArray(key, next);
    try {
      setCurrentUser({ ...user, ...next[index], id: user.id, userType: user.userType });
    } catch (error) {
      setStorageArray(key, records);
      throw error;
    }
    return true;
  } catch {
    return false;
  }
}

function workspaceRecords() {
  const events = readEvents().filter(item => item.id != null && eventStatus(item) !== "Deleted");
  const calls = getStorageArray(STORAGE_KEYS.CREW_CALLS).filter(item => getCrewCallId(item) != null &&
    !item.deleted && !item.isDeleted && !item.deletedAt && !["deleted", "draft", "private"].includes(item.status));
  return [
    ...events.map(data => ({ type: "event", id: data.id, data })),
    ...calls.map(data => ({ type: "crewCall", id: getCrewCallId(data), data, closed: !isCrewOpen(data) })),
    ...getPosts().map(data => ({ type: "gatherPost", id: data.id, data })),
  ];
}

function owned(entry, account) {
  if (entry.type === "event") return isEventOwner(account, entry.data);
  if (entry.type === "crewCall") return ownsRecord(account, getCrewCallOwner(entry.data), getCrewCallOwnerType(entry.data));
  return isOwner(entry.data, { id: account.id, type: account.userType });
}

export function workspaceItems(account, page) {
  if (!ownsRecord(getCurrentUser(), account)) return [];
  const records = workspaceRecords();
  const saved = page === "saved";
  const refs = getStorageArray(saved ? STORAGE_KEYS.SAVED_ITEMS : STORAGE_KEYS.ARCHIVED_ITEMS)
    .filter(ref => referenceOwner(ref, account));
  const items = [];
  for (const entry of records) {
    const ref = refs.find(item => referenceTarget(item, entry.type, entry.id));
    const created = entry.data.createdAt ?? entry.data.created_at;
    let date = created || entry.data.date;
    let dateLabel = created ? "Posted" : "Event date";
    if (saved) {
      if (!ref) continue;
      if (Number.isFinite(Date.parse(ref.savedAt))) { date = ref.savedAt; dateLabel = "Saved"; }
    } else {
      if (!owned(entry, account)) continue;
      entry.owned = true;
      const crew = entry.type === "crewCall";
      const archived = crew ? entry.closed : Boolean(ref);
      if (archived !== (page === "archive")) continue;
      if (archived) {
        const archivedAt = crew ? entry.data.archivedAt : ref.archivedAt;
        if (Number.isFinite(Date.parse(archivedAt))) { date = archivedAt; dateLabel = crew ? "Closed" : "Archived"; }
      }
    }
    items.push({ ...entry, date, dateLabel });
  }
  return items.sort((a,b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
}

export function changeWorkspaceItem(account, entry, action) {
  if (!ownsRecord(getCurrentUser(), account)) throw Error("Your account changed. Reload this page.");
  if (action !== "unsave") {
    const current = workspaceRecords().find(item => item.type === entry.type && String(item.id) === String(entry.id));
    if (!current || !owned(current, account)) throw Error("This post is unavailable for this account.");
    if (entry.type === "crewCall") {
      if (action !== "archive") throw Error("This listing action is unavailable.");
      return manageCrewCall(account, entry.id, "close");
    }
  }
  const key = action === "unsave" ? STORAGE_KEYS.SAVED_ITEMS : STORAGE_KEYS.ARCHIVED_ITEMS;
  const refs = readCollection(key);
  const matches = item => referenceOwner(item, account) && referenceTarget(item, entry.type, entry.id);
  if (action === "archive") {
    if (!refs.some(matches)) setStorageArray(key, [...refs, {
      accountId: account.id, accountType: account.userType, featureType: entry.type,
      recordId: entry.id, archivedAt: new Date().toISOString(),
    }]);
  } else if (["unsave", "restore"].includes(action)) {
    setStorageArray(key, refs.filter(item => !matches(item)));
  }
}

export { CONTENT_TYPES };
