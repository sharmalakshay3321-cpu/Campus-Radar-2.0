import {
  createId, getAccountId, getCrewCallId, getCrewCallOwner, getCrewCallOwnerType,
  getCurrentUser, getStorageArray, ownsRecord, readCollection, referenceOwner,
  referenceTarget, resolveAccountType, STORAGE_KEYS as K, writeCollections,
} from "../../utils/storage.js";

export const CREW_CATEGORIES = ["Competition", "Project", "Club", "Research", "Startup", "Hackathon", "Hiring", "Other"];
export const CREW_CALLS_CHANGE = "campusRadar:crew-calls-change";
export const applicationCallId = item => String(item.crewCallId ?? item.callId ?? item.listingId);
export const applicationId = item => item.id ?? item._id ?? item.applicationId;
export const studentApplication = item => resolveAccountType(item.applicantId, item.applicantType) === "student";
export const myApplication = (item, account) => account?.userType === "student" &&
  studentApplication(item) && String(item.applicantId) === account.id;

export function skillList(value) {
  const skills = Array.isArray(value) ? value : String(value || "").split(",");
  return [...new Set(skills.map(skill => skill.trim()).filter(Boolean))];
}

export function deadlineBoundary(date) {
  // Midnight following the selected campus date (Asia/Kolkata).
  if (!date) return NaN;
  const day = date.slice(0, 10);
  const end = Date.parse(day + "T18:30:00Z");
  return Number.isFinite(end) && new Date(end).toISOString().startsWith(day) ? end : NaN;
}

function acceptedCount(call, applications) {
  return applications.filter(item => applicationCallId(item) === String(getCrewCallId(call)) && item.status === "accepted").length;
}

export function remainingOpenings(call, applications) {
  return Math.max(0, Number(call.openings ?? 1) - acceptedCount(call, applications));
}

export function isCrewOpen(call, applications = getStorageArray(K.APPLICATIONS), now = Date.now()) {
  return Boolean(call && !call.deleted && !call.isDeleted && !call.deletedAt &&
    ["active", "open", undefined].includes(call.status) && !call.closed && !call.archived &&
    !call.isClosed && !call.isArchived && !(deadlineBoundary(call.deadline) <= now) &&
    remainingOpenings(call, applications) > 0);
}

export function ownsCrewCall(user, call) {
  return ownsRecord(user, getCrewCallOwner(call), getCrewCallOwnerType(call));
}

// Convert older form records once. Keep hidden/deleted legacy records private.
function convertListing(call, archive) {
  if (call.deleted || call.deletedAt || call.isDeleted || ["private", "draft", "deleted"].includes(call.status)) return call;
  const currentFormat = Array.isArray(call.categories) && Array.isArray(call.requiredSkills) &&
    call.id != null && !("reopenable" in call || "posterId" in call);
  if (currentFormat && ["active", "archived"].includes(call.status)) return call;
  const id = String(getCrewCallId(call));
  const owner = getCrewCallOwner(call);
  const createdById = typeof owner === "object" ? getAccountId(owner) : owner;
  const createdByType = getCrewCallOwnerType(call);
  const closed = call.closed || call.isClosed || call.archived || call.isArchived ||
    !["active", "open", undefined].includes(call.status);
  const archived = closed || (call.archivedAt === undefined && archive.some(ref =>
    referenceTarget(ref, "crewCall", id) && referenceOwner(ref, {id: String(createdById), userType: createdByType})));
  const categories = [call.categories ?? call.category ?? []].flat();
  return {
    id, createdById, createdByType, posterName: call.posterName,
    title: call.title || call.teamName || call.name || "Crew Call",
    description: call.description ?? call.whatLookingFor ?? call.details ?? "",
    categories: [...new Set(categories.map(value => CREW_CATEGORIES.includes(value) ? value : "Other"))],
    requiredSkills: skillList(call.requiredSkills ?? call.skills ?? call.skillsRequired),
    currentTeamSize: call.currentTeamSize ?? call.teamSize ?? call.currentMembers ?? 0,
    openings: Number(call.openings ?? call.openPositions ?? call.peopleNeeded ?? 1),
    deadline: call.deadline ?? call.projectDeadline ?? "", contactInformation: call.contactInformation ?? "",
    image: call.image || call.bannerImage || call.imageUrl, createdAt: call.createdAt ?? call.created_at,
    archivedAt: call.archivedAt, status: archived ? "archived" : "active",
  };
}

function notification(item, kind, call, now) {
  const submitted = kind === "submitted";
  const messages = {
    submitted: "You have a new application to review.",
    accepted: "Your application has been accepted.",
    rejected: "Your application was rejected.",
  };
  return {
    id: `crew-${item.id}-${kind}`, applicationId: item.id, text: messages[kind],
    recipientId: submitted ? call.createdById : item.applicantId,
    recipientType: submitted ? call.createdByType : "student",
    to: submitted ? `/crew-calls/${encodeURIComponent(call.id)}/applications` : "/crew-calls/my-applications",
    read: false, createdAt: new Date(now).toISOString(),
  };
}

// All three closure paths end here. Resolve pending applications in the same write as the listing.
function persist(previous, calls, applications, notices = [], now = Date.now()) {
  calls = calls.map(call => {
    if (call.deleted || call.isDeleted || call.deletedAt || call.status !== "active" || isCrewOpen(call, applications, now)) return call;
    return { ...call, status: "archived", archivedAt: new Date(now).toISOString() };
  });
  applications = applications.map(item => {
    const call = calls.find(call => String(call.id) === applicationCallId(item));
    const oldRejection = ["rejected_pending", "archive_pending"].includes(item.status);
    if (!oldRejection && !(item.status === "pending" && call?.status === "archived")) return item;
    if (studentApplication(item)) notices.push(notification(item, "rejected", call, now));
    return { ...item, status: "rejected" };
  });
  const changes = [];
  if (calls.some((item, i) => item !== previous.calls[i])) changes.push([K.CREW_CALLS, calls]);
  if (applications.some((item, i) => item !== previous.applications[i])) changes.push([K.APPLICATIONS, applications]);
  if (notices.length) {
    const existing = readCollection(K.NOTIFICATIONS);
    const added = notices.filter(item => !existing.some(old => old.id === item.id));
    if (added.length) changes.push([K.NOTIFICATIONS, [...added, ...existing]]);
  }
  if (changes.length) {
    writeCollections(changes);
    window.dispatchEvent(new Event(CREW_CALLS_CHANGE));
  }
  return { calls, applications };
}

export function reconcileCrewCalls(now = Date.now()) {
  const calls = readCollection(K.CREW_CALLS);
  const applications = readCollection(K.APPLICATIONS);
  if ([...calls, ...applications].some(row => !row || typeof row !== "object" || Array.isArray(row))) {
    throw Error("Stored Crew Calls data could not be read safely.");
  }
  if (calls.some(call => getCrewCallId(call) == null)) throw Error("A stored listing is missing its ID.");
  const archive = readCollection(K.ARCHIVED_ITEMS);
  const listings = calls.map(call => convertListing(call, archive));
  const oldFields = ["additionalRemarks", "linkedin", "posterContact", "rejectedAt", "archivePendingAt", "acceptedAt"];
  const converted = applications.map(item => {
    if (item.id != null && item.crewCallId != null && item.applicantId != null && Array.isArray(item.skills) &&
        item.status && item.status !== "review" && !oldFields.some(key => key in item)) {
      return item;
    }
    const applicantId = item.applicantId ?? item.userId ?? item.createdById;
    if (applicantId == null || applicationCallId(item) === "undefined") {
      throw Error("A stored application is missing its applicant or listing.");
    }
    return {
      id: applicationId(item) ?? `${applicantId}-${applicationCallId(item)}-${item.createdAt || ""}`,
      crewCallId: applicationCallId(item), applicantId, applicantType: resolveAccountType(applicantId, item.applicantType),
      applicantName: item.applicantName ?? item.name, skills: skillList(item.skills),
      reasonToJoin: item.reasonToJoin ?? item.reason, contactInformation: item.contactInformation,
      createdAt: item.createdAt, status: item.status === "review" ? "pending" : item.status || "pending",
    };
  });
  return persist({ calls, applications }, listings, converted, [], now);
}

function currentAccount(account) {
  const user = getCurrentUser();
  if (!ownsRecord(user, account)) throw Error("Your account changed. Sign in again.");
  return user;
}

export function saveCrewCall(account, id, form) {
  const user = currentAccount(account);
  const data = reconcileCrewCalls();
  const old = data.calls.find(item => String(item.id) === id && !item.deleted && !item.isDeleted && !item.deletedAt);
  if (id && (!old || !ownsCrewCall(user, old))) throw Error("Only the owner can edit this listing.");
  const title = form.title.trim();
  const description = form.description.trim();
  const categories = CREW_CATEGORIES.filter(category => form.categories.includes(category));
  const requiredSkills = skillList(form.requiredSkills);
  const currentTeamSize = Number(form.currentTeamSize);
  const openings = Number(form.openings);
  if (!title || !description || !categories.length || !requiredSkills.length) {
    throw Error("Enter a title, description, category and required skills.");
  }
  if (String(form.currentTeamSize).trim() === "" || !Number.isInteger(currentTeamSize) || currentTeamSize < 0) {
    throw Error("Enter a whole team size of zero or more.");
  }
  if (!Number.isInteger(openings) || openings < 1) throw Error("Enter a positive whole number of openings.");
  if (old && openings < acceptedCount(old, data.applications)) throw Error("Openings cannot be lower than the number already accepted.");
  if (form.deadline && !Number.isFinite(deadlineBoundary(form.deadline))) throw Error("Enter a valid deadline.");
  const listing = {
    ...old, id: old?.id ?? createId("crew"), createdById: user.id, createdByType: user.userType,
    status: old?.status ?? "active", createdAt: old?.createdAt ?? new Date().toISOString(),
    title, description, categories, currentTeamSize, openings, requiredSkills,
    deadline: form.deadline || "", contactInformation: form.contactInformation?.trim() || "",
  };
  const calls = old ? data.calls.map(call => call === old ? listing : call) : [...data.calls, listing];
  persist(data, calls, data.applications);
  return listing.id;
}

export function submitCrewApplication(account, callId, details) {
  const user = currentAccount(account);
  const data = reconcileCrewCalls();
  const call = data.calls.find(item => String(item.id) === callId);
  if (user.userType !== "student" || !isCrewOpen(call, data.applications) || ownsCrewCall(user, call)) {
    throw Error("This listing cannot accept an application from this account.");
  }
  if (data.applications.some(item => applicationCallId(item) === callId && myApplication(item, user))) {
    throw Error("You already applied to this listing.");
  }
  if (!details.reasonToJoin?.trim() || !details.contactInformation?.trim()) throw Error("Enter your reason for joining and contact information.");
  if (!call.createdById || !call.createdByType) throw Error("The listing owner could not be identified.");
  const item = {
    id: createId("application"), crewCallId: callId, applicantId: user.id, applicantType: "student",
    applicantName: user.name, skills: skillList(details.skills), reasonToJoin: details.reasonToJoin.trim(),
    contactInformation: details.contactInformation.trim(), status: "pending", createdAt: new Date().toISOString(),
  };
  persist(data, data.calls, [...data.applications, item], [notification(item, "submitted", call, Date.now())]);
}

export function changeCrewApplication(account, callId, id, action) {
  const user = currentAccount(account);
  const data = reconcileCrewCalls();
  const call = data.calls.find(item => String(item.id) === callId);
  const item = data.applications.find(row => applicationCallId(row) === callId && String(row.id) === String(id));
  const decisions = { accept: "accepted", reject: "rejected", withdraw: "withdrawn" };
  if (!Object.hasOwn(decisions, action) || item?.status !== "pending" || !isCrewOpen(call, data.applications)) {
    throw Error("This application can no longer be changed.");
  }
  const status = decisions[action];
  const allowed = action === "withdraw" ? myApplication(item, user) : ownsCrewCall(user, call) && studentApplication(item);
  if (!allowed) throw Error("This action is unavailable for your account.");
  // Older workspaces could contain multiple attempts from one student.
  if (action === "accept" && data.applications.some(row => applicationCallId(row) === callId &&
      row.status === "accepted" && String(row.applicantId) === String(item.applicantId))) {
    throw Error("This student already has an accepted application.");
  }
  const applications = data.applications.map(row => row === item ? { ...row, status } : row);
  const notices = action === "withdraw" ? [] : [notification(item, status, call, Date.now())];
  persist(data, data.calls, applications, notices);
}

export function manageCrewCall(account, callId, action) {
  const user = currentAccount(account);
  const data = reconcileCrewCalls();
  const call = data.calls.find(item => String(item.id) === String(callId));
  if (!call || !ownsCrewCall(user, call)) throw Error("Only the owner can manage this listing.");
  if (action === "delete") {
    const changes = [K.SAVED_ITEMS, K.ARCHIVED_ITEMS].map(key =>
      [key, readCollection(key).filter(ref => !referenceTarget(ref, "crewCall", callId))]);
    changes.push([K.CREW_CALLS, data.calls.filter(row => row !== call)]);
    changes.push([K.APPLICATIONS, data.applications.filter(row => applicationCallId(row) !== String(callId))]);
    writeCollections(changes);
    window.dispatchEvent(new Event(CREW_CALLS_CHANGE));
    return;
  }
  if (action !== "close" || call.status !== "active") throw Error("This listing cannot be closed.");
  const closed = { ...call, status: "archived", archivedAt: new Date().toISOString() };
  persist(data, data.calls.map(row => row === call ? closed : row), data.applications);
}
