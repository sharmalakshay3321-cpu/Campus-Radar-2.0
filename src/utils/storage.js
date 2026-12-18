// ========================================
// CAMPUS RADAR - SHARED STORAGE UTILITIES
// ========================================

// Shared localStorage keys
export const STORAGE_KEYS = {
  USERS: "campusRadar_users",
  CLUBS: "campusRadar_clubs",
  CURRENT_USER: "campusRadar_currentUser",
  EVENTS: "campusRadar_events",
  CREW_CALLS: "campusRadar_crewCalls",
  APPLICATIONS: "campusRadar_applications",
  GATHER_POSTS: "campusRadar_gatherPosts",
  SAVED_ITEMS: "campusRadar_savedItems",
  ARCHIVED_ITEMS: "campusRadar_archivedItems",
  SETTINGS: "campusRadar_settings",
  NOTIFICATIONS: "campusRadar_notifications",
};


export const SESSION_CHANGE = "campusRadar:session-change";
export const NOTIFICATIONS_CHANGE = "campusRadar:notifications-change";

export function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function getStorageArray(key) {
  const data = readStorage(key, []);
  return Array.isArray(data) ? data.filter((item) => item && typeof item === "object" && !Array.isArray(item)) : [];
}

export function setStorageArray(key, data) {
  const existing = localStorage.getItem(key);
  if (!Array.isArray(data) || (existing !== null && !Array.isArray(JSON.parse(existing)))) {
    throw new Error("Campus Radar could not write this collection.");
  }
  localStorage.setItem(key, JSON.stringify(data));
  if (key === STORAGE_KEYS.NOTIFICATIONS) window.dispatchEvent(new Event(NOTIFICATIONS_CHANGE));
}

export function getCurrentUser() {
  return normalizeAccount(readStorage(STORAGE_KEYS.CURRENT_USER, null));
}

export function getAccountId(account) {
  return account?.id ?? account?._id ?? account?.userId ?? account?.clubId;
}

export function normalizeAccount(account, collectionType) {
  if (!account || typeof account !== "object") return null;

  const userType = String(collectionType ?? account.userType ?? account.accountType ?? account.type ?? account.role ?? "")
    .toLowerCase().replace(/^user$/, "student");
  const rawId = getAccountId(account);

  if (!["student", "club"].includes(userType) ||
      !["string", "number"].includes(typeof rawId) || !String(rawId).trim()) return null;

  const user = { ...account, id: String(rawId), userType };
  delete user.password;
  const name = (userType === "club" ? user.clubName || user.organizationName : "") ||
    user.name || user.displayName || user.fullName || user.username;
  user.name = typeof name === "string" && name.trim() ? name.trim() : (userType === "club" ? "Campus Club" : "Student");
  return user;
}

export function setCurrentUser(account) {
  const user = normalizeAccount(account);
  if (!user) throw new Error("Invalid Campus Radar account.");
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
  window.dispatchEvent(new Event(SESSION_CHANGE));
  return user;
}

export function logoutUser() {
  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  window.dispatchEvent(new Event(SESSION_CHANGE));
}

export function createId(prefix) {
  return `${prefix}-${crypto.randomUUID()}`;
}

// Old references sometimes have only an ID. Both collections must be readable
// and exactly one role must own that ID before we can attribute the record.
export function resolveAccountType(id, type) {
  if (type) return type === "user" ? "student" : type;
  if (id == null) return undefined;
  try {
    const matches = record => String(getAccountId(record)) === String(id);
    const student = readCollection(STORAGE_KEYS.USERS).some(matches);
    const club = readCollection(STORAGE_KEYS.CLUBS).some(matches);
    if (student !== club) return student ? "student" : "club";
  } catch { /* Unreadable identity data cannot establish ownership. */ }
  return undefined;
}

export function referenceOwner(ref, account) {
  return ref && ownsRecord(account, ref.accountId ?? ref.userId, ref.accountType);
}

export function referenceTarget(ref, type, id) {
  return ref && (ref.featureType ?? ref.itemType) === type && String(ref.recordId ?? ref.itemId) === String(id);
}

// Mutation paths must distinguish an empty collection from a failed read.
export function readCollection(key) {
  const raw = localStorage.getItem(key);
  const records = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(records)) throw Error("Stored data could not be read.");
  return records;
}

export function writeCollections(changes) {
  const written = [];
  try {
    for (const [key, records] of changes) {
      readCollection(key);
      const previous = localStorage.getItem(key);
      localStorage.setItem(key, JSON.stringify(records));
      written.push([key, previous]);
    }
  } catch (error) {
    for (const [key, previous] of written.reverse()) {
      if (previous === null) localStorage.removeItem(key);
      else localStorage.setItem(key, previous);
    }
    throw error;
  }
  if (changes.some(([key]) => key === STORAGE_KEYS.NOTIFICATIONS)) {
    window.dispatchEvent(new Event(NOTIFICATIONS_CHANGE));
  }
}

export function ownsRecord(user, owner, ownerType) {
  const ownerId = typeof owner === "object" ? getAccountId(owner) : owner;
  const rawType = ownerType ?? owner?.userType ?? owner?.accountType ?? owner?.type;
  const type = String(rawType ?? "").toLowerCase().replace(/^user$/, "student");
  return Boolean(user && ["club","student"].includes(user.userType) && ownerId != null && user.id === String(ownerId) &&
    user.userType === resolveAccountType(ownerId, type));
}

export function getCrewCallId(call) {
  return call?.id ?? call?._id ?? call?.callId ?? call?.crewCallId;
}

export function getCrewCallOwner(call) {
  return call?.createdById ?? call?.createdBy ?? call?.clubId ?? call?.posterId ?? call?.userId;
}

export function getCrewCallOwnerType(call) {
  const recordedType = String(call?.createdByType ?? call?.posterType ?? "").toLowerCase();
  if (["student", "club"].includes(recordedType)) return recordedType;
  if (call?.isClubPost || call?.clubId != null) return "club";

  // Earlier versions labeled some club listings as "user".
  const owner = getCrewCallOwner(call);
  const ownerId = typeof owner === "object" ? getAccountId(owner) : owner;
  return resolveAccountType(ownerId, owner?.userType);
}

export function recipientMatches(item, account) {
  return Boolean(item && ["string","number"].includes(typeof item.id) && typeof item.text === "string" && item.text.trim() &&
    ownsRecord(account, item.recipientId, item.recipientType));
}

export function getUnreadNotifications(userId, userType) {
  const account = { id: userId, userType };
  return getStorageArray(STORAGE_KEYS.NOTIFICATIONS).filter(item => recipientMatches(item, account) && item.read !== true).length;
}

// Account collections keep local credentials. Session snapshots omit passwords.
function normalizedEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function findAccount(accounts, email) {
  return accounts.find(account => normalizedEmail(account?.email) === email);
}

function registerAccount(type, details, email, password) {
  const club = type === "club";
  const key = club ? STORAGE_KEYS.CLUBS : STORAGE_KEYS.USERS;
  const address = normalizedEmail(email);
  if (!(details.name || details.clubName) || !address || !password?.trim()) {
    return { success: false, message: "Provide a name, email and password." };
  }

  try {
    const accounts = readCollection(key);
    if (findAccount(accounts, address)) {
      return { success: false, message: "An account with this email already exists." };
    }
    const user = { id: createId(club ? "club" : "user"), userType: type, email: address, ...details };
    setStorageArray(key, [...accounts, { ...user, password }]);
    return { success: true, user };
  } catch {
    return { success: false, message: "The account could not be saved in this browser." };
  }
}

export function registerStudent(student) {
  return registerAccount("student", {
    name: student.name?.trim(),
    bio: "",
    skills: [],
    interests: [],
  }, student.email, student.password);
}

export function registerClub(club) {
  return registerAccount("club", {
    clubName: club.clubName?.trim(),
    category: club.category?.trim() || "",
    description: club.description?.trim() || "",
  }, club.email, club.password);
}

function loginAccount(type, email, password) {
  const key = type === "club" ? STORAGE_KEYS.CLUBS : STORAGE_KEYS.USERS;
  const address = normalizedEmail(email);
  const account = address && findAccount(getStorageArray(key), address);
  if (!account) return { success: false, field: "email", message: `No ${type} account found with this email.` };
  if (!password || account.password !== password) {
    return { success: false, field: "password", message: "Incorrect password. Please try again." };
  }

  try {
    return { success: true, user: setCurrentUser({ ...account, userType: type }) };
  } catch {
    return { success: false, field: "general", message: "The session could not be saved in this browser." };
  }
}

export function loginStudent(email, password) {
  return loginAccount("student", email, password);
}

export function loginClub(email, password) {
  return loginAccount("club", email, password);
}
