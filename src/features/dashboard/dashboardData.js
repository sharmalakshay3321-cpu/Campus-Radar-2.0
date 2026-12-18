import { applicationCallId, myApplication, isCrewOpen, ownsCrewCall, remainingOpenings } from "../crew-calls/crewCallStorage";
import {
  getCrewCallId,
  getStorageArray, ownsRecord, STORAGE_KEYS,
} from "../../utils/storage";
import { eventDateTime, eventPoster, eventStatus, isEventOwner } from "../events/eventStorage";
import { clubPath, getClubs } from "../clubs/clubUtils";
import { getPublicIdentity } from "../profiles/avatars";
import { getPosts } from "../gather/gatherStorage";

const LIMIT = 3;
const dateLabel = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

function isAvailable(record) {
  return !record.archived && !record.isArchived && !record.closed && !record.isClosed &&
    !["archived", "deleted", "closed", "filled", "inactive", "cancelled", "canceled", "expired"].includes(
      String(record.status ?? "").toLowerCase()
    );
}

function newestFirst(a, b) {
  return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
}

function callPath(call) {
  return `/crew-calls/${encodeURIComponent(getCrewCallId(call))}`;
}

function callTitle(call) {
  return call.title || call.teamName || call.name || "Untitled Crew Call";
}

export function readDashboard(account, now = Date.now()) {
  const isClub = account.userType === "club";
  const applications = getStorageArray(STORAGE_KEYS.APPLICATIONS);

  const events = getStorageArray(STORAGE_KEYS.EVENTS)
    .filter((event) => event.id != null && eventStatus(event, now) === "Upcoming" &&
      (!isClub || isEventOwner(account, event)))
    .map((event) => ({
      event,
      starts: eventDateTime(event),
    }))
    .filter(({ starts }) => Number.isFinite(starts))
    .sort((a, b) => a.starts - b.starts)
    .slice(0, LIMIT)
    .map(({ event, starts }) => ({
      id: event.id,
      title: event.title || event.eventName || "Untitled event",
      marker: dateLabel.format(starts),
      image: eventPoster(event),
      detail: [event.time || event.startTime, event.location || event.venue].filter(Boolean).join(" · "),
      to: `/events/${encodeURIComponent(event.id)}`,
    }));

  const allCalls = getStorageArray(STORAGE_KEYS.CREW_CALLS).filter(
    (call) => getCrewCallId(call) != null && !call.deleted && !call.isDeleted && !call.deletedAt &&
      String(call.status ?? "").toLowerCase() !== "deleted"
  );
  const callsById = new Map(allCalls.map((call) => [String(getCrewCallId(call)), call]));
  const openCalls = allCalls.filter((call) => isCrewOpen(call, applications, now));
  const crewCalls = openCalls.filter((call) => !isClub || ownsCrewCall(account, call))
    .sort(newestFirst)
    .slice(0, LIMIT)
    .map((call) => {
      const id = getCrewCallId(call);
      const remaining = remainingOpenings(call, applications);
      const skills = call.requiredSkills ?? call.skillsRequired ?? call.skills;
      return {
        id,
        title: callTitle(call),
        skills: (Array.isArray(skills) ? skills : typeof skills === "string" ? skills.split(",") : [])
          .filter((skill) => typeof skill === "string" && skill.trim()).slice(0, 3),
        marker: Number.isFinite(remaining) ? `${remaining} ${remaining === 1 ? "opening" : "openings"}` : "",
        to: callPath(call),
      };
    });

  const posts = getPosts().filter((post) => isAvailable(post) &&
    (post.postType !== "poll" || !(Date.parse(post.expiresAt) <= now)) &&
    (!isClub || ownsRecord(account, post.createdById ?? post.createdBy, post.createdByType))
  ).sort(newestFirst).slice(0, LIMIT).map((post) => ({
    id: post.id,
    title: post.title || "Untitled post",
    detail: isClub ? post.category : getPublicIdentity(post.createdById ?? post.createdBy, post.createdByType)?.name || post.authorName,
    excerpt: post.content.slice(0, 160),
    marker: { discussion: "Discussion", pitch: "Pitch", poll: "Poll" }[post.postType] || "",
    to: `/gather/${encodeURIComponent(post.id)}`,
  }));

  const clubs = getClubs();

  let updates;
  if (isClub) {
    const pendingByCall = new Map();
    for (const application of applications) {
      const id = applicationCallId(application);
      const call = callsById.get(id);
      if (isCrewOpen(call, applications, now) && ownsCrewCall(account, call) && application.status === "pending") {
        pendingByCall.set(id, (pendingByCall.get(id) ?? 0) + 1);
      }
    }

    updates = [...pendingByCall]
      .sort((a, b) => newestFirst(callsById.get(a[0]), callsById.get(b[0])))
      .slice(0, LIMIT)
      .map(([id, pending]) => ({
        id,
        title: callTitle(callsById.get(id)),
        marker: `${pending} waiting for review`,
        status: "pending",
        to: `${callPath(callsById.get(id))}/applications`,
      }));
  } else {
    const labels = { pending: "Pending", accepted: "Accepted", rejected: "Rejected", withdrawn: "Withdrawn" };
    updates = applications
      .filter((application) => callsById.has(applicationCallId(application)) &&
        myApplication(application, account))
      .sort(newestFirst)
      .slice(0, LIMIT)
      .map((application, index) => {
        const callId = applicationCallId(application);
        const call = callsById.get(callId);
        return {
          id: application.id ?? application._id ?? `${callId}-${index}`,
          title: callTitle(call),
          marker: labels[application.status ?? "pending"] || "Application recorded",
          status: application.status,
          to: "/crew-calls/my-applications",
        };
      });
  }

  return {
    events, crewCalls, posts, updates,
    clubs: clubs.slice(0, LIMIT).map((club) => ({
      id: club.id, title: club.name, detail: club.category, to: clubPath(club.id),
      image: club.logoUrl,
      initials: club.short,
    })),
  };
}
