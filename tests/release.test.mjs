import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { loginClub, loginStudent, readCollection, STORAGE_KEYS as K } from "../src/utils/storage.js";
import { changeCrewApplication, deadlineBoundary, isCrewOpen, manageCrewCall, reconcileCrewCalls, remainingOpenings, submitCrewApplication, saveCrewCall } from "../src/features/crew-calls/crewCallStorage.js";

let data;
let failKey;
beforeEach(() => {
  data = new Map();
  failKey = "";
  globalThis.localStorage = {
    get length() { return data.size; },
    key: index => [...data.keys()][index],
    getItem: key => data.get(key) ?? null,
    setItem(key, value) {
      if (key === failKey) throw Error("Storage full");
      data.set(key, String(value));
    },
    removeItem: key => data.delete(key),
  };
  globalThis.window = { dispatchEvent() {} };
});

const save = (key, rows) => localStorage.setItem(key, JSON.stringify(rows));
const student = () => loginStudent("student@example.test", "StudentTest1!").user;
const club = () => loginClub("club@example.test", "ClubTest1!").user;
const application = { skills: ["Drawing"], reasonToJoin: "I can draw the repair cards.", contactInformation: "desk@example.test" };

function seedCrewScenario() {
  save(K.USERS, [{ id:"test-student", userType:"student", name:"Test Student", email:"student@example.test", password:"StudentTest1!" }]);
  save(K.CLUBS, [{ id:"test-club", userType:"club", clubName:"Test Club", email:"club@example.test", password:"ClubTest1!" }]);
  save(K.CREW_CALLS, [
    {id:"test-crew",title:"Review test",createdById:"test-club",createdByType:"club",status:"open",openings:1,contactInformation:"bench-team@example.test"},
    {id:"test-map",title:"Student test",createdById:"test-student",createdByType:"student",status:"open",openings:2},
  ]);
  save(K.APPLICATIONS,[{id:"test-pending",crewCallId:"test-crew",applicantId:"test-student",applicantType:"student",status:"pending",createdAt:new Date().toISOString()}]);
  save(K.NOTIFICATIONS,[]);
}



const listingFields = {
  title: "Campus map review", description: "Test the route between campus labs.",
  categories: ["Research", "Project"], openings: "2", currentTeamSize: "0",
  requiredSkills: "Sketching, Testing", contactInformation: "", deadline: "",
};
const scenarioId = "test-crew";
const rows = () => readCollection(K.APPLICATIONS);

test("students and clubs can publish; edits retain applications and cannot invalidate capacity", () => {
  seedCrewScenario();
  const user = student();
  for (const invalid of [{ openings: 0 }, { currentTeamSize: "" }, { currentTeamSize: -1 },
    { openings: 1.5 }, { categories: [] }, { requiredSkills: "" }, { title: "  " }, { description: "" }]) {
    assert.throws(() => saveCrewCall(user, null, { ...listingFields, ...invalid }));
  }
  const id = saveCrewCall(user, null, listingFields);
  assert.equal(readCollection(K.CREW_CALLS).find(row => row.id === id).createdByType, "student");
  const owner = club();
  assert.throws(() => saveCrewCall(owner, id, listingFields));
  const other = saveCrewCall(owner, null, listingFields);
  assert.throws(() => submitCrewApplication(owner, id, application));
  student();
  assert.throws(() => submitCrewApplication(user, id, application));
  assert.throws(() => submitCrewApplication(user, other, {}));
  submitCrewApplication(user, other, application);
  const pending = rows().at(-1);
  assert.throws(() => submitCrewApplication(user, other, application));
  assert.throws(() => changeCrewApplication(user, other, pending.id, "accept"));
  club();
  changeCrewApplication(owner, other, pending.id, "accept");
  const second = {...pending, id: "second", applicantId: "second", status: "accepted"};
  save(K.APPLICATIONS, [...rows(), second]);
  assert.throws(() => saveCrewCall(owner, other, { ...listingFields, openings: 1 }));
  saveCrewCall(owner, other, { ...listingFields, openings: 4, title: "Updated map" });
  const updated = readCollection(K.CREW_CALLS).find(row => row.id === other);
  assert.equal(updated.status, "archived");
  assert.equal(updated.title, "Updated map");
  assert.equal(updated.createdById, owner.id);
  assert.equal(rows().filter(row => row.crewCallId === other).length, 2);
});

test("withdrawal and rejection are final, prevent reapplication and protect applicant identity", () => {
  for (const action of ["withdraw", "reject"]) {
    seedCrewScenario();
    const user = student(), owner = club();
    assert.throws(() => changeCrewApplication(owner, scenarioId, "test-pending", "withdraw"));
    if (action === "withdraw") student();
    changeCrewApplication(action === "withdraw" ? user : owner, scenarioId, "test-pending", action);
    assert.equal(rows()[0].status, action === "withdraw" ? "withdrawn" : "rejected");
    student();
    assert.throws(() => submitCrewApplication(user, scenarioId, application));
    club();
    for (const next of ["accept", "reject", "restore"]) {
      assert.throws(() => changeCrewApplication(owner, scenarioId, "test-pending", next));
    }
    assert.equal(readCollection(K.NOTIFICATIONS).length, action === "withdraw" ? 0 : 1);
  }
});

test("last acceptance archives, rejects other pending applicants once, rollback protects all records", () => {
  seedCrewScenario();
  const owner = club();
  save(K.APPLICATIONS, [...rows(), {...rows()[0], id:"other", applicantId:"other-student"},
    {...rows()[0], id:"withdrawn", applicantId:"former", status:"withdrawn"}]);
  reconcileCrewCalls();
  const before = new Map(data);
  failKey = K.NOTIFICATIONS;
  assert.throws(() => changeCrewApplication(owner, scenarioId, "test-pending", "accept"));
  assert.deepEqual(data, before);
  failKey = "";
  changeCrewApplication(owner, scenarioId, "test-pending", "accept");
  assert.deepEqual(rows().map(row => row.status), ["accepted","rejected","withdrawn"]);
  const listing = readCollection(K.CREW_CALLS)[0];
  assert.equal(listing.status, "archived");
  assert.equal(remainingOpenings(listing, rows()), 0);
  assert.throws(() => changeCrewApplication(owner, scenarioId, "test-pending", "accept"));
  assert.throws(() => changeCrewApplication(owner, scenarioId, "other", "accept"));
  assert.throws(() => manageCrewCall(owner, scenarioId, "reopen"));
  reconcileCrewCalls();
  assert.equal(readCollection(K.NOTIFICATIONS).length, 2);
  assert(!JSON.stringify(readCollection(K.NOTIFICATIONS)).includes("@"));
});

test("end of deadline in Kolkata, immediate manual closure and permanent deletion", () => {
  seedCrewScenario();
  const end = Date.parse("2031-05-06T18:30:00Z");
  assert.equal(deadlineBoundary("2031-05-06"), end);
  save(K.CREW_CALLS, readCollection(K.CREW_CALLS).map(row => ({...row, deadline:"2031-05-06"})));
  const owner = club();
  assert(isCrewOpen(reconcileCrewCalls(end-1).calls[0], rows(), end-1));
  reconcileCrewCalls(end);
  assert.equal(rows()[0].status, "rejected");
  assert.equal(readCollection(K.CREW_CALLS)[0].status, "archived");
  seedCrewScenario();
  assert.throws(() => manageCrewCall(student(), scenarioId, "close"));
  club();
  manageCrewCall(owner, scenarioId, "close");
  assert.equal(rows()[0].status, "rejected");
  assert.throws(() => submitCrewApplication(student(), scenarioId, application));
  club();
  const target = {featureType: "crewCall", recordId: scenarioId, accountId: "reader"};
  const other = {...target,featureType:"event"};
  save(K.SAVED_ITEMS,[target,other]);
  save(K.ARCHIVED_ITEMS,[target,other]);
  manageCrewCall(owner, scenarioId, "delete");
  assert.deepEqual(rows(), []);
  assert.deepEqual(readCollection(K.SAVED_ITEMS), [other]);
  assert.deepEqual(readCollection(K.ARCHIVED_ITEMS), [other]);
  assert.throws(() => submitCrewApplication(student(), scenarioId, application));
});

test("old open, archive and temporary decisions convert once while unrelated data survives", () => {
  seedCrewScenario();
  const old = rows()[0];
  save(K.APPLICATIONS, [{...old, status:"rejected_pending", rejectedAt:"2026-01-01", posterContact:"old"},
    {...old, id:"other", status:"archive_pending", archivePendingAt:"2026-01-02"}]);
  save(K.ARCHIVED_ITEMS, [{featureType:"crewCall", recordId:scenarioId, accountId:"test-club", accountType:"club"}]);
  save(K.EVENTS, [{id:"unrelated"}]);
  const result = reconcileCrewCalls();
  assert.equal(result.calls[0].status,"archived");
  assert.equal(result.calls[1].status,"active");
  assert.deepEqual(rows().map(row => row.status), ["rejected","rejected"]);
  assert(rows().every(row => !("posterContact" in row) && !("rejectedAt" in row)));
  const after = new Map(data);
  reconcileCrewCalls();
  assert.deepEqual(data, after);
  assert.deepEqual(readCollection(K.EVENTS), [{id:"unrelated"}]);
});

test("an overdue decision or submission closes recruitment even without a page reload", t => {
  const boundary = deadlineBoundary("2031-05-06");
  let now = boundary - 1;
  t.mock.method(Date, "now", () => now);
  seedCrewScenario();
  const owner = club();
  const listing = { ...listingFields, deadline: "2031-05-06" };
  const id = saveCrewCall(owner, null, listing);
  submitCrewApplication(student(), id, application);
  const pending = rows().at(-1);
  const another = saveCrewCall(club(), null, listing);
  now = boundary;
  assert.throws(() => changeCrewApplication(owner, id, pending.id, "accept"));
  assert.equal(rows().at(-1).status, "rejected");
  assert.throws(() => submitCrewApplication(student(), another, application));
  assert.equal(rows().length, 2);
  const notices = readCollection(K.NOTIFICATIONS);
  assert.deepEqual(notices.map(row => row.recipientId), ["test-student", "test-club"]);
  assert.equal(notices[0].to, "/crew-calls/my-applications");
  assert.equal(notices[1].to, `/crew-calls/${id}/applications`);
});

test("unreadable Crew records stay intact when an update cannot be safely performed", () => {
  seedCrewScenario();
  const owner = club();
  for (const invalid of ["{", "{}", "[null]", "[{}]"]) {
    data.set(K.APPLICATIONS, invalid);
    const before = new Map(data);
    assert.throws(() => manageCrewCall(owner, scenarioId, "close"));
    assert.deepEqual(data, before);
  }
});
