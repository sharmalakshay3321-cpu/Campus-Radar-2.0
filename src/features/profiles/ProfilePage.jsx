import "../../components/FeatureBanner.css";
import { useRef, useState } from "react";
import { Link, Navigate, useOutletContext, useParams, useSearchParams } from "react-router-dom";
import EditProfileModal from "./EditProfileModal";
import AvatarSelection from "./AvatarSelection";
import IdentityImage from "./IdentityImage";
import { getAccountAvatar, getPublicStudent } from "./avatars";
import { normalizeProfile, saveCurrentUser } from "./profileStorage";
import { getPublicActivity } from "./publicActivity";
import { clubPath, publicUrl } from "../clubs/clubUtils";
import { profileVisibility } from "../settings/accountSettings";
import profileBanner from "../../assets/profile-courtyard.jpg";
import "./ProfilePage.css";

export default function ProfilePage() {
  const account = useOutletContext();
  const { userId } = useParams();
  const [query] = useSearchParams();
  if (!userId && account.userType === "club") return <Navigate replace to={clubPath(account.id)} />;
  const owner = account.userType === "student" && (!userId || userId === account.id);
  const student = owner ? account : getPublicStudent(userId);
  if (!student) return <main className="student-profile"><section className="student-panel"><h1>Student profile not found</h1><Link to="/dashboard">Back to dashboard</Link></section></main>;
  return <StudentProfile key={student.id} student={student} owner={owner} startEditing={owner && query.get("edit") === "1"} />;
}

function StudentProfile({ student, owner, startEditing }) {
  const profile = normalizeProfile(student);
  const [modal, setModal] = useState(startEditing ? "edit" : "");
  const [tab, setTab] = useState("Overview");
  const [notice, setNotice] = useState("");
  const trigger = useRef(null);
  const privateView = !owner && profileVisibility(student) !== "public";
  const academics = [["Course", profile.course], ["Branch", profile.branch], ["Year", profile.year], ["Semester", profile.semester]].filter(([, value]) => value);
  const links = [["LinkedIn", publicUrl(profile.linkedin)], ["Website", publicUrl(profile.website)]].filter(([, value]) => value);
  const activity = !privateView ? getPublicActivity(student) : { crew: [], gather: [] };

  const allPosts = [...activity.crew.slice(0, 3), ...activity.gather.slice(0, 3)];
  const recentPosts = [activity.crew[0], activity.gather[0]].filter(Boolean);
  const visiblePosts = tab === "Overview" ? recentPosts : allPosts;

  function openModal(event, target) {
    trigger.current = event.currentTarget;
    setModal(target);
  }

  function closeModal() {
    setModal("");
    trigger.current?.focus();
  }

  function save(changes) {
    if (!owner || !saveCurrentUser({ ...profile, ...changes }, student)) {
      setNotice("Could not save your profile.");
      return false;
    }
    setNotice("Profile updated.");
    return true;
  }

  return (
    <main className="student-profile">
      <Link className="student-back" to="/dashboard"> Back to dashboard</Link>
      <header className="student-identity">
        <div className="student-cover-banner">
          <img className="student-cover" src={profileBanner} alt="" />
          <div className="student-cover-copy">
            <p className="student-cover-label">Profile</p>
            <p className="student-cover-tagline">A little about you. A lot to discover.</p>
          </div>
        </div>
        <div className="student-identity-body">
          <IdentityImage name={profile.name} source={getAccountAvatar(profile)} className="student-avatar" />
          <div className="student-name"><h1>{profile.name}</h1>{!privateView && (profile.course || profile.branch || profile.year) && <p>{[profile.course, profile.branch, profile.year].filter(Boolean).join(" · ")}</p>}</div>
          {!privateView && links.length > 0 && <div className="student-social-actions">
            {links.map(([label, url]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label} </a>)}
          </div>}
        </div>
        {owner && <div className="student-profile-actions">
          <button type="button" onClick={(e) => openModal(e, "edit")}>Edit profile</button>
          <button type="button" onClick={(e) => openModal(e, "avatar")}>Change avatar</button>
        </div>}
      </header>
      {notice && <p role="status">{notice}</p>}
      {privateView ? <section className="student-panel"><h2>This profile is private</h2></section> : (
        <>
          <nav className="student-tabs" aria-label="Student profile sections">
            {["Overview", "Public posts"].map((item) => <button type="button" key={item} aria-pressed={tab === item}
              aria-controls="student-profile-section" onClick={() => setTab(item)}>{item}</button>)}
          </nav>
          <div id="student-profile-section">
          {tab === "Overview" && <div className="student-profile-grid">
            {(profile.bio || owner) && <section className="student-panel"><h2>About</h2><p>{profile.bio || "Add a short introduction."}</p></section>}
            {(academics.length > 0 || owner) && <section className="student-panel"><h2>Academic information</h2>
              {academics.length ? <dl>{academics.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <p>Add your course, branch, year or semester.</p>}
            </section>}
            {(profile.skills.length > 0 || profile.interests.length > 0 || owner) && (
              <section className="student-panel">
                <h2>Skills &amp; interests</h2>
                {[["Skills", profile.skills], ["Interests", profile.interests]].map(([label, values]) =>
                  (values.length > 0 || owner) && <div className="student-chip-group" key={label}><h3>{label}</h3>{values.length ? <ul className="student-chips">
                    {values.map((value, index) => <li key={index}>{value}</li>)}
                  </ul> : <p>Add {label.toLowerCase()} to your profile.</p>}</div>
                )}
              </section>
            )}
          </div>}
          <section className="student-panel student-public-posts"><h2>{tab === "Overview" ? "Recent public activity" : "Public posts"}</h2>
            {visiblePosts.length ? <ul className="student-links">
              {visiblePosts.map((post) => <li key={post.to}><Link to={post.to}>{post.title} </Link>{post.meta && <small>{post.meta}</small>}</li>)}
            </ul> : <p>No public posts yet.</p>}
          </section>
          {owner && tab === "Overview" && <section className="student-panel student-public-posts"><h2>Account</h2>{profile.email && <p>Login email · {profile.email}</p>}<Link to="/settings">Open settings</Link></section>}
          </div>
        </>
      )}
      {modal === "edit" && <EditProfileModal profile={profile} onSave={save} onClose={closeModal} />}
      {modal === "avatar" && <AvatarSelection selectedAvatarId={profile.avatarId} onSelect={(avatarId) => { if (save({ avatarId })) closeModal(); }} onClose={closeModal} />}
    </main>
  );
}
