import { isCrewOpen, remainingOpenings } from "../crew-calls/crewCallStorage";
import { getCrewCallId, getCrewCallOwner, getCrewCallOwnerType, getStorageArray, ownsRecord, STORAGE_KEYS } from "../../utils/storage";
import { getPosts } from "../gather/gatherStorage";

function visible(record) {
  return !record.archived && !record.isArchived && !record.closed && !record.isClosed &&
    !record.deleted && !record.isDeleted && !record.deletedAt &&
    !["archived", "closed", "deleted", "inactive", "filled", "expired", "draft", "private"].includes(String(record.status || "").toLowerCase());
}

export function getPublicActivity(account) {
  const now = Date.now();
  const applications = getStorageArray(STORAGE_KEYS.APPLICATIONS);
  const crew = getStorageArray(STORAGE_KEYS.CREW_CALLS).filter((call) => {
    const id = getCrewCallId(call);
    return id != null && isCrewOpen(call, applications, now) &&
      ownsRecord(account, getCrewCallOwner(call), getCrewCallOwnerType(call));
  }).map((call) => {
    const id = getCrewCallId(call);
    const skills = call.requiredSkills ?? call.skillsRequired ?? call.skills;
    const remaining = remainingOpenings(call, applications);
    return {
      id, title: call.title || call.teamName || call.name || "Crew Call",
      meta: Number.isFinite(remaining) ? `${remaining} ${remaining === 1 ? "opening" : "openings"}` : "",
      summary: Array.isArray(skills) ? skills.join(" · ") : skills,
      to: `/crew-calls/${encodeURIComponent(id)}`,
    };
  });

  const gather = getPosts().filter((post) =>
    visible(post) &&
    ownsRecord(account, post.createdById ?? post.createdBy, post.createdByType) &&
    (post.postType !== "poll" || !(Date.parse(post.expiresAt) <= now))
  ).map((post) => ({
    id: post.id, title: post.title || "Gather post",
    meta: { discussion: "Discussion", pitch: "Pitch", poll: "Poll" }[post.postType],
    summary: post.content || post.description || post.problem || "",
    to: `/gather/${encodeURIComponent(post.id)}`,
  }));
  return { crew, gather };
}
