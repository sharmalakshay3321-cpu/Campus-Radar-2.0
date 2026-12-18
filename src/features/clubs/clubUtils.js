import { getStorageArray, normalizeAccount, STORAGE_KEYS } from "../../utils/storage";

export function initials(name = "") {
  return String(name).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase();
}

export function publicUrl(value) {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value.trim())) return "";
  try { return new URL(value).href; } catch { return ""; }
}

function publicClub(record) {
  const account = normalizeAccount(record, "club");
  if (!account || record.deleted || record.isDeleted || record.status === "deleted") return null;

  return {
    id: account.id,
    name: account.name,
    category: record.category || "",
    description: record.description || (Array.isArray(record.about) ? record.about.join("\n\n") : record.about) || record.tagline || "",
    tagline: record.tagline || "",
    short: record.short || initials(account.name),
    logoUrl: record.logoUrl ?? record.logo ?? "",
    coverUrl: record.coverUrl ?? record.coverImage ?? record.cover ?? "",
    contactEmail: record.contactEmail || "",
    website: publicUrl(record.website),
    instagram: publicUrl(record.instagram),
    linkedin: publicUrl(record.linkedin),
    activities: Array.isArray(record.activities) ? record.activities : [],
  };
}

export function getClubs() {
  const result = new Map();
  const registered = getStorageArray(STORAGE_KEYS.CLUBS)
    .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
  for (const record of registered) {
    const club = publicClub(record);
    if (club && !result.has(club.id)) result.set(club.id, club);
  }
  return [...result.values()];
}

export function getClub(id) {
  return getClubs().find((club) => club.id === String(id));
}

export function clubPath(id) {
  return `/clubs/${encodeURIComponent(id)}`;
}
