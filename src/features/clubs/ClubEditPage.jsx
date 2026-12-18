import BackLink from "../../components/BackLink";
import { useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { ownsRecord } from "../../utils/storage";
import { saveCurrentUser } from "../profiles/profileStorage";
import { clubPath, getClub, publicUrl } from "./clubUtils";
import "./ClubPage.css";
import "./Clubdetailspage.css";

const CATEGORIES = ["Technical", "Cultural", "Sports", "Arts and Literature", "Social Service", "Other"];
const MAX_IMAGE_BYTES = 512 * 1024;

export default function ClubEditPage() {
  const account = useOutletContext();
  const { clubId } = useParams();
  const club = getClub(clubId);
  if (!club || !ownsRecord(account, clubId, "club")) {
    return <main className="club-space"><section className="club-panel"><h1>Club editing unavailable</h1><p>Only the registered club account can edit this profile.</p><BackLink to="/clubs">Back to Clubs</BackLink></section></main>;
  }

  return <ClubEditor key={clubId} club={club} account={account} />;
}

function ClubEditor({ club, account }) {
  const [draft, setDraft] = useState(club);
  const [error, setError] = useState("");
  const [loadingImage, setLoadingImage] = useState(false);
  const navigate = useNavigate();

  function update(key, value) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError("");
  }

  function chooseImage(key, input) {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) || file.size > MAX_IMAGE_BYTES) {
      setError("Choose a PNG, JPG, WebP, or GIF image up to 512 KB.");
      return;
    }
    setLoadingImage(true);
    const reader = new FileReader();
    reader.onload = () => {
      const preview = new Image();
      preview.onload = () => { update(key, reader.result); setLoadingImage(false); };
      preview.onerror = () => { setError("This file could not be displayed as an image."); setLoadingImage(false); };
      preview.src = reader.result;
    };
    reader.onerror = () => { setError("The image could not be read."); setLoadingImage(false); };
    reader.readAsDataURL(file);
  }

  function save(event) {
    event.preventDefault();
    const profile = {
      ...draft, name: draft.name.trim(), description: draft.description.trim(), contactEmail: draft.contactEmail.trim(),
    };
    if (!profile.name || !profile.category) return setError("Enter a club name and select a category.");
    if (profile.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.contactEmail)) {
      return setError("Enter a valid public contact email.");
    }
    for (const key of ["website", "instagram", "linkedin"]) {
      const value = draft[key].trim();
      if (value && !publicUrl(value)) return setError("Social and website links must start with https:// or http://.");
      profile[key] = publicUrl(value);
    }
    if (!saveCurrentUser(profile, account)) return setError("The profile could not be saved. Your draft is still here.");
    navigate(clubPath(club.id));
  }

  return (
    <main className="club-space">
      <BackLink to={clubPath(club.id)}>Back to club profile</BackLink>
      <header className="club-page-heading"><h1>Edit club profile</h1><p>Manage the details students see when they discover your club.</p></header>
      <form className="club-editor" onSubmit={save} noValidate>
        <section className="club-panel"><h2>Identity</h2><div className="club-edit-fields">
          <label>Club name<input required maxLength={100} value={draft.name} onChange={(e) => update("name", e.target.value)} /></label>
          <label>Category<select required value={draft.category} onChange={(e) => update("category", e.target.value)}>
            <option value="">Choose a category</option>{[...new Set([...CATEGORIES, draft.category].filter(Boolean))].map((name) => <option key={name}>{name}</option>)}
          </select></label>
        </div></section>
        <section className="club-panel"><h2>About</h2><label>Club description<textarea rows={4} maxLength={1400} value={draft.description} onChange={(e) => update("description", e.target.value)} /></label></section>
        <section className="club-panel"><h2>Branding</h2><p>PNG, JPG, WebP or GIF, up to 512 KB per image.</p><div className="club-edit-fields">
          {[["logoUrl", "Club logo"], ["coverUrl", "Cover image"]].map(([key, label]) => <div key={key}>
            {draft[key] && <img className="club-brand-image" src={draft[key]} alt={label + " preview"} onError={(e) => { e.currentTarget.hidden = true; }} key={draft[key]} />}
            <label>{draft[key] ? `Replace ${label.toLowerCase()}` : label}<input disabled={loadingImage} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => chooseImage(key, e.target)} /></label>
            {draft[key] && <button className="club-button" type="button" disabled={loadingImage} onClick={() => update(key, "")}>Remove {label.toLowerCase()}</button>}
          </div>)}
        </div></section>
        <section className="club-panel"><h2>Official contact and links</h2><div className="club-edit-fields">
          <label>Public contact email<input type="email" value={draft.contactEmail} onChange={(e) => update("contactEmail", e.target.value)} /></label>
          {[["website", "Website"], ["instagram", "Instagram"], ["linkedin", "LinkedIn"]].map(([key, label]) => (
            <label key={key}>{label}<input type="url" value={draft[key]} onChange={(e) => update(key, e.target.value)} /></label>
          ))}
        </div><p>Your login email stays private.</p></section>
        {error && <p role="alert">{error}</p>}
        <div className="club-actions"><button type="submit" className="club-button club-button--primary" disabled={loadingImage}>Save changes</button><Link className="club-button" to={clubPath(club.id)}>Cancel</Link></div>
      </form>
    </main>
  );
}
