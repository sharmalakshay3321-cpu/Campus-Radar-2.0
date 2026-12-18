import {
  createId, getAccountId, getCurrentUser, getStorageArray, ownsRecord, readCollection,
  referenceOwner, referenceTarget, resolveAccountType, STORAGE_KEYS, writeCollections,
} from "../../utils/storage.js";

const {
  GATHER_POSTS,
  SAVED_ITEMS,
  ARCHIVED_ITEMS,
  NOTIFICATIONS
} = STORAGE_KEYS;
export const categories = ["Academics", "Campus Life", "Clubs", "Events", "Placements", "Technology", "Wellbeing", "Other"];
export const stages = {
  IDEA: "Idea",
  GATHERING_SUPPORT: "Gathering Support",
  IN_PROGRESS: "In Progress",
  MADE_HAPPEN: "Made Happen"
};
const text = value => typeof value === "string" ? value.trim() : "";
export const list = value => Array.isArray(value) ? value : [];
export function number(value) {
  if (typeof value !== "string" && typeof value !== "number") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : 0;
}

export const closed = post => Date.now() >= Date.parse(post.expiresAt);
export function getIdentity() {
  const user = getCurrentUser();
  return user && {
    id: user.id,
    type: user.userType,
    name: user.name
  };
}

function postOwner(post) {
  const owner = post.createdById ?? post.createdBy;
  const id = typeof owner === "object" ? getAccountId(owner) : owner;
  return member({ id, type: post.createdByType || owner?.userType || owner?.type });
}

export function isOwner(post, user) {
  const owner = postOwner(post);
  return Boolean(owner?.type && user && ownsRecord({ id: user.id, userType: user.type }, owner.id, owner.type));
}

function checkSession(user) {
  const current = getIdentity();
  if (!current || current.id !== user?.id || current.type !== user.type) throw Error("Your account changed. Reload before continuing.");
}

// Legacy lists used untyped IDs. New memberships identify both account and role.
function member(value) {
  const id = value?.id ?? value?.userId ?? value;
  if (!["string", "number"].includes(typeof id) || !String(id).trim()) return null;
  const role = text(value?.type ?? value?.userType).toLowerCase();
  return {
    id: String(id),
    type: role === "user" ? "student" : role || resolveAccountType(id),
    name: text(value?.name)
  };
}

function sameMember(a, b) {
  return a && b && a.id === b.id && a.type === b.type;
}

export function members(values) {
  const result = [];
  for (const value of list(values)) {
    const account = member(value);
    if (account && !result.some(entry => sameMember(entry, account))) result.push(account);
  }
  return result;
}

export const includesUser = (values, user) => members(values).some(entry => sameMember(entry, user));
export function count(post, field) {
  const value = post[field];
  return field === "comments" ? list(value).length : members(value).length;
}

export function countLabel(post, field) {
  const total = count(post, field);
  return `${total} ${total === 1 ? field.slice(0, -1) : field}`;
}

function stage(value) {
  const key = text(value).toUpperCase().replace(/[ -]+/g, "_");
  return Object.hasOwn(stages, key) ? key : "IDEA";
}

function display(record) {
  const postType = ["discussion", "poll", "pitch"].includes(record.postType) ? record.postType : "discussion";
  const post = {
    ...record,
    postType
  };
  for (const key of ["title", "content", "description", "summary", "problemStatement", "proposedSolution", "expectedImpact", "authorName", "authorInitials", "category"]) post[key] = text(post[key]);
  for (const key of ["tags", "options"]) post[key] = list(post[key]).filter(v => typeof v === "string" && v.trim());
  post.status = post.postType === "pitch" ? stage(post.status) : post.status;
  post.content ||= post.summary || post.description || text(post.question) || text(post.problem);
  return post;
}

const validPost = p => p?.type === "gatherPost" && ["number", "string"].includes(typeof p.id) &&
  !p.deleted && !p.isDeleted && !p.deletedAt && p.status !== "deleted";
export function getPosts() {
  return getStorageArray(GATHER_POSTS).filter(validPost).map(display);
}

export const findPost = id => getPosts().find(p => String(p.id) === String(id));

function currentPost(id, user) {
  checkSession(user);
  const records = readCollection(GATHER_POSTS);
  const post = records.find(p => validPost(p) && String(p.id) === String(id));
  if (!post) throw Error("This post is unavailable for changes.");
  return { records, post };
}

function ownerOnly(post, user) {
  if (!isOwner(post, user)) throw Error("Only the author can manage this post.");
}

function bookmarkMatches(item, id, user) {
  return referenceTarget(item, "gatherPost", id) && referenceOwner(item, user && { id: user.id, userType: user.type });
}

export function isSaved(id, user) {
  return getStorageArray(SAVED_ITEMS).some(item => bookmarkMatches(item, id, user));
}

export function toggleSaved(id, user) {
  currentPost(id, user);
  const items = readCollection(SAVED_ITEMS);
  const saved = items.some(item => bookmarkMatches(item, id, user));
  writeCollections([[SAVED_ITEMS, saved ? items.filter(item => !bookmarkMatches(item, id, user)) : [...items, {
    accountId: user.id,
    accountType: user.type,
    featureType: "gatherPost",
    recordId: id,
    savedAt: new Date().toISOString()
  }]]]);
}

export function validateDraft(type, draft) {
  const title = text(draft.title);
  const content = text(draft.content);
  if (!["discussion", "pitch", "poll"].includes(type)) throw Error("Choose a post type.");
  const minTitle = type === "pitch" ? 1 : 5;
  if (title.length < minTitle || title.length > 140) throw Error(`Title must contain ${minTitle}–140 characters.`);
  if (type === "pitch" && (!content || content.length > 240)) throw Error("Enter a short summary of up to 240 characters.");
  if (type !== "pitch" && (content.length < 10 || content.length > 5000)) throw Error("Details must contain 10–5000 characters.");
  if (!categories.includes(draft.category)) throw Error("Choose a category.");
  const tags = [...new Set(list(draft.tags).map(t => text(t).replace(/^#/, "")).filter(Boolean))];
  if (tags.length > 8) throw Error("Use up to eight tags.");
  const fields = {
    title,
    content,
    category: draft.category,
    tags
  };
  if (type === "pitch") {
    for (const key of ["problemStatement", "proposedSolution", "expectedImpact"]) {
      fields[key] = text(draft[key]);
      if (fields[key].length > 5000) throw Error("Limit each proposal field to 5000 characters.");
    }
    if (!fields.problemStatement) throw Error("Describe the problem you want to solve.");
    if (!fields.proposedSolution) throw Error("Describe your proposed solution.");
  }
  if (type === "poll") {
    fields.options = list(draft.options).map(text);
    if (fields.options.length < 2 || fields.options.length > 10 || fields.options.some(v => !v || v.length > 100)) throw Error("Enter 2–10 options of 1–100 characters each.");
    if (new Set(fields.options.map(v => v.toLowerCase())).size !== fields.options.length) throw Error("Use distinct poll options.");
    fields.allowMultiple = Boolean(draft.allowMultiple);
  }
  return fields;
}

export function hasVotes(post) {
  return members(post.voterIds).length > 0 || Object.values(post.votes || {}).some(v => number(v) > 0);
}

export function publish(user, type, draft, id) {
  checkSession(user);
  const records = readCollection(GATHER_POSTS);
  const fields = validateDraft(type, draft);
  const now = new Date().toISOString();
  if (id != null) {
    const old = records.find(p => validPost(p) && String(p.id) === String(id));
    if (!old) throw Error("This post is unavailable.");
    ownerOnly(old, user);
    if (type !== (old.postType || "discussion")) throw Error("The post type cannot change.");
    if (type === "poll" && hasVotes(old)) {
      const changedOptions = JSON.stringify(old.options) !== JSON.stringify(fields.options);
      if (changedOptions || Boolean(old.allowMultiple) !== fields.allowMultiple) {
        throw Error("Voting has started. Keep the original options and voting mode.");
      }
    }
    writeCollections([[GATHER_POSTS, records.map(p => p === old ? {
      ...old,
      ...fields,
      updatedAt: now
    } : p)]]);
    return id;
  }
  const post = {
    ...fields,
    id: createId("gather"),
    type: "gatherPost",
    postType: type,
    createdById: user.id,
    createdByType: user.type,
    authorName: user.name,
    createdAt: now,
    updatedAt: now,
    comments: [],
    reactions: []
  };
  if (type === "pitch") {
    post.status = "IDEA";
    post.supporters = [];
  }
  if (type === "poll") {
    if (![1, 3, 7, 14, 30].includes(Number(draft.expiry))) throw Error("Choose a valid poll duration.");
    Object.assign(post, {
      votes: {},
      voterIds: [],
      expiresAt: new Date(Date.now() + Number(draft.expiry) * 86400000).toISOString()
    });
  }
  writeCollections([[GATHER_POSTS, [post, ...records]]]);
  return post.id;
}

function addVote(post, user, selected) {
  if (post.postType !== "poll" || closed(post)) throw Error("This poll is closed.");
  const voters = list(post.voterIds);
  if (includesUser(voters, user)) throw Error("You already voted in this poll.");
  const choices = [...new Set(list(selected))];
  if (!choices.length || (!post.allowMultiple && choices.length > 1) ||
      choices.some(option => !list(post.options).includes(option))) {
    throw Error("Select valid poll options.");
  }

  // Keep previous totals, including older ballots that recorded only a voter ID.
  const votes = Object.assign(Object.create(null), post.votes);
  for (const option of choices) {
    votes[option] = number(votes[option]) + 1;
  }
  return { votes, voterIds: [...voters, { id: user.id, type: user.type, choices }] };
}

function addComment(post, user, value) {
  const content = text(value?.content);
  if (!content || content.length > 5000) throw Error("Write a comment of 1–5000 characters.");
  const comments = list(post.comments);
  const parent = value.parentId && comments.find(c => c?.id === value.parentId && !c.parentId);
  if (value.parentId && !parent) throw Error("This comment is unavailable for replies.");

  const comment = {
    id: createId("comment"), content, parentId: parent?.id || null,
    userId: user.id, authorType: user.type, authorName: user.name,
    createdAt: new Date().toISOString(),
  };
  const recipient = parent ? member({ id: parent.userId, type: parent.authorType }) : postOwner(post);
  if (recipient?.type && !sameMember(recipient, user)) {
    const notice = {
      id: "notification-" + comment.id,
      recipientId: recipient.id,
      recipientType: recipient.type,
      text: parent ? "Someone replied to your Gather comment." : "Someone commented on your Gather post.",
      to: `/gather/${encodeURIComponent(post.id)}`,
      createdAt: comment.createdAt,
      read: false,
    };
    return { comments: [...comments, comment], notice };
  }
  return { comments: [...comments, comment] };
}

export function changePost(id, user, action, value) {
  const { records, post } = currentPost(id, user);
  const changes = [];
  if (action === "comment") {
    const { comments, notice } = addComment(post, user, value);
    post.comments = comments;
    if (notice) changes.push([NOTIFICATIONS, [notice, ...readCollection(NOTIFICATIONS)]]);
  } else if (action === "vote") {
    Object.assign(post, addVote(post, user, value));
  } else if (action === "status") {
    ownerOnly(post, user);
    if (post.postType !== "pitch" || !Object.hasOwn(stages, value)) throw Error("Choose a valid Pitch stage.");
    if (post.status === value) return;
    post.status = value;
    post.updatedAt = new Date().toISOString();
  } else if (action === "supporters" || action === "reactions") {
    if (action === "supporters" && (post.postType !== "pitch" || isOwner(post, user))) {
      throw Error("Only other accounts can support this Pitch.");
    }
    const entries = list(post[action]);
    post[action] = includesUser(entries, user)
      ? entries.filter(entry => !sameMember(member(entry), user))
      : [...entries, user];
  } else {
    throw Error("Unknown Gather action.");
  }

  // currentPost reads a fresh copy. Save the post and any comment notice together.
  writeCollections([[GATHER_POSTS, records], ...changes]);
}

export function deletePost(id, user) {
  const { records, post } = currentPost(id, user);
  ownerOnly(post, user);
  const keep = records.filter(p => p !== post);
  const changes = [[GATHER_POSTS, keep]];
  for (const key of [SAVED_ITEMS, ARCHIVED_ITEMS]) changes.push([key, readCollection(key).filter(item => !referenceTarget(item, "gatherPost", id))]);
  writeCollections(changes);
}
