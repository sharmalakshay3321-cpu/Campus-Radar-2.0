import { useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { LogOut } from "lucide-react";
import { logoutUser } from "../../utils/storage";
import { clubPath, getClub } from "../clubs/clubUtils";
import { getAccountAvatar } from "../profiles/avatars";
import IdentityImage from "../profiles/IdentityImage";
import { profileVisibility, saveVisibility } from "./accountSettings";
import "./SettingsPage.css";

export default function SettingsPage() {
  const account = useOutletContext();
  const navigate = useNavigate();
  const [visibility, setVisibility] = useState(() => profileVisibility(account));
  const [notice, setNotice] = useState(null);
  const club = account.userType === "club";
  const profileRoute = club ? clubPath(account.id) : "/profile";
  const clubInfo = club ? getClub(account.id) : null;

  function update(value) {
    try {
      saveVisibility(account, value);
      setVisibility(value);
      setNotice({ text: "Settings saved." });
    } catch {
      setNotice({ text: "Could not save settings in this browser.", error: true });
    }
  }

  function logout() {
    try {
      logoutUser();
      navigate("/login-selection", { replace: true });
    } catch {
      setNotice({ text: "Could not log out. Please try again.", error: true });
    }
  }

  return (
    <main className="account-settings">
      <Link className="account-settings-back" to="/dashboard"> Back to dashboard</Link>
      <header className="account-settings-heading"><h1>{club ? "Club settings" : "Student settings"}</h1><p>Manage this account and its Campus Radar preferences.</p></header>
      {notice && <p className="account-settings-notice" role={notice.error ? "alert" : "status"}>{notice.text}</p>}
      <div className="account-settings-grid">
        <section className="account-settings-panel">
          <h2>{club ? "Organization account" : "Personal account"}</h2>
          <div className="account-settings-identity">
            <IdentityImage name={account.name} source={getAccountAvatar(account)} className="account-settings-avatar" />
            <div><strong>{account.name}</strong>{account.email && <p>Private login email · {account.email}</p>}</div>
          </div>
          <Link to={profileRoute}>{club ? "View club profile" : "View my profile"} </Link>
        </section>
        <section className="account-settings-panel">
          <h2>{club ? "Club information and branding" : "Personal and academic information"}</h2>
          <p>{club ? "Manage your organization’s name, category, description, logo, and cover." : "Manage your bio, course, skills, interests, and public links."}</p>
          <Link to={club ? profileRoute + "/edit" : "/profile?edit=1"}>{club ? "Edit club profile" : "Edit student profile"} </Link>
        </section>
        {club ? <section className="account-settings-panel">
          <h2>Public contact and socials</h2><p>{clubInfo?.contactEmail || "No public contact email has been set."}</p>
          <Link to={profileRoute + "/edit"}>Edit official contact and links </Link>
        </section> : <section className="account-settings-panel">
          <h2>Profile visibility</h2><p>A private profile shows your name and avatar. Posts you’ve published can still appear in feature feeds.</p>
          <fieldset><legend>Choose who can see your profile details</legend>
            {["public", "private"].map((value) => <label key={value}>
              <input type="radio" name="profileVisibility" value={value} checked={visibility === value} onChange={() => update(value)} />
              {value === "public" ? "Public" : "Private"}
            </label>)}
          </fieldset>
        </section>}
      </div>
      <section className="account-settings-panel account-settings-about">
        <div><h2>About Campus Radar</h2><p>A browser-only campus community prototype.</p></div>
        <button type="button" onClick={logout}><LogOut size={16} aria-hidden="true" /> Log out</button>
      </section>
    </main>
  );
}
