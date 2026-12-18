import { clubPath, getClub, initials } from "../clubs/clubUtils";
import { getAccountId, getStorageArray, normalizeAccount, STORAGE_KEYS } from "../../utils/storage";
import avatar1 from "../../assets/a1.webp";
import avatar2 from "../../assets/a2.webp";
import avatar3 from "../../assets/a3.webp";
import avatar4 from "../../assets/a4.webp";
import avatar5 from "../../assets/a5.webp";
import avatar6 from "../../assets/a6.webp";
import avatar7 from "../../assets/a7.webp";

export const AVATARS = [
  { id: "a1", name: "Avatar 1", src: avatar1 },
  { id: "a2", name: "Avatar 2", src: avatar2 },
  { id: "a3", name: "Avatar 3", src: avatar3 },
  { id: "a4", name: "Avatar 4", src: avatar4 },
  { id: "a5", name: "Avatar 5", src: avatar5 },
  { id: "a6", name: "Avatar 6", src: avatar6 },
  { id: "a7", name: "Avatar 7", src: avatar7 },
];

export const DEFAULT_AVATAR_ID = "a1";

export const PLACEHOLDER_AVATAR =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120">
      <rect width="120" height="120" rx="60" fill="#e8e9ed"/>
      <circle cx="60" cy="43" r="21" fill="#a3a7b3"/>
      <path d="M20 110c4-24 19-36 40-36s36 12 40 36" fill="#a3a7b3"/>
    </svg>
  `);

export function getAvatar(id) {
  return AVATARS.find((avatar) => avatar.id === id) || AVATARS[0];
}

export function clubInitialsImage(name) {
  const letters = initials(name).replace(/[^\p{L}\p{N}]/gu, "");
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#e1ebdb"/><text x="32" y="39" text-anchor="middle" fill="#36563b" font-family="sans-serif" font-size="21" font-weight="700">${letters}</text></svg>`
  );
}

export function getAccountAvatar(account) {
  if (account?.userType === "club") return (account.logoUrl ?? account.logo) || clubInitialsImage(account.name);
  const selected = AVATARS.find((avatar) => avatar.id === account?.avatarId);
  return selected?.src || account?.avatarUrl || account?.profileImage || account?.avatar ||
    (account?.userType === "student" ? getAvatar(DEFAULT_AVATAR_ID).src : PLACEHOLDER_AVATAR);
}

export function getPublicStudent(id) {
  if (id == null) return null;
  const record = getStorageArray(STORAGE_KEYS.USERS).find((item) => String(getAccountId(item)) === String(id));
  if (!record || record.deleted || record.isDeleted || record.status === "deleted") return null;
  const account = normalizeAccount(record, "student");
  if (!account) return null;
  const { name, userType, avatarId, avatarUrl, profileImage, avatar, bio, course, branch, year, semester, skills, interests, linkedin, website } = account;
  return { id: account.id, name, userType, avatarId, avatarUrl, profileImage, avatar, bio, course, branch, year, semester, skills, interests, linkedin, website };
}

export function getPublicIdentity(id, type) {
  if (id == null) return null;
  if (type === "club") {
    const club = getClub(id);
    return club ? { name: club.name, avatar: club.logoUrl || clubInitialsImage(club.name), to: clubPath(club.id) } : null;
  }
  if (type && !["student", "user"].includes(type)) return null;
  const account = getPublicStudent(id);
  return account ? { name: account.name, avatar: getAccountAvatar(account), to: `/users/${encodeURIComponent(account.id)}` } :
    !type ? getPublicIdentity(id, "club") : null;
}
