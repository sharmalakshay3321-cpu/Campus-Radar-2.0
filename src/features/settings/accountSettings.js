import { getCurrentUser, ownsRecord, STORAGE_KEYS } from "../../utils/storage.js";

function keyFor(account) {
  return `${STORAGE_KEYS.SETTINGS}:${account.userType}:${account.id}`;
}

function readSettings(account) {
  const stored = JSON.parse(localStorage.getItem(keyFor(account)) ?? "{}");
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) throw Error("Invalid settings.");
  return stored;
}

export function profileVisibility(account) {
  try {
    const { profileVisibility = "public" } = readSettings(account);
    return profileVisibility === "public" ? "public" : "private";
  } catch {
    // Unreadable settings must never expose a private profile.
    return "private";
  }
}

export function saveVisibility(account, value) {
  if (!ownsRecord(getCurrentUser(), account) || account.userType !== "student") throw Error("The account changed.");
  if (!["public", "private"].includes(value)) throw Error("Choose a profile visibility.");
  const settings = readSettings(account);
  settings.profileVisibility = value;
  localStorage.setItem(keyFor(account), JSON.stringify(settings));
}
