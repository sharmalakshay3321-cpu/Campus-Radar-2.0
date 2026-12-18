import "../../components/FeatureBanner.css";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import clubsBanner from "../../assets/clubs-courtyard.jpg";
import IdentityImage from "../profiles/IdentityImage";
import { clubPath, getClubs } from "./clubUtils";
import "./ClubPage.css";

export default function ClubPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const clubs = getClubs();
  const categories = [...new Set(clubs.map((club) => club.category).filter(Boolean))].sort();
  const query = search.trim().toLowerCase();
  const visible = clubs.filter((club) => (!category || club.category === category) &&
    [club.name, club.description, club.category, club.tagline].join(" ").toLowerCase().includes(query));

  return (
    <main className="club-space">
      <header className="club-directory-hero">
        <div className="club-page-heading">
          <h1>Explore Campus Clubs</h1>
          <p>Find your community, explore your interests, and connect with people who share your passion.</p>
        </div>
        <img className="club-directory-banner" src={clubsBanner} alt="Campus Radar Clubs illustration" />
      </header>
      <section className="club-directory-controls" aria-label="Find clubs">
        <label className="club-search"><Search size={18} aria-hidden="true" />
          <input type="search" aria-label="Search clubs" placeholder="Search clubs, categories or interests" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <fieldset className="club-filter"><legend>Category</legend><div>
          <button type="button" aria-pressed={!category} onClick={() => setCategory("")}>All</button>
          {categories.map((name) => <button type="button" key={name} aria-pressed={category === name} onClick={() => setCategory(category === name ? "" : name)}>{name}</button>)}
        </div></fieldset>
      </section>
      {visible.length ? <div className="club-directory-grid">
        {visible.map((club) => <Link key={club.id} className="club-directory-card" to={clubPath(club.id)}>
          <div className="club-card-identity">
            <IdentityImage name={club.name} source={club.logoUrl} fallback={club.short} className="club-identity-mark" />
            <div><h2>{club.name}</h2>{club.category && <span className="club-category">{club.category}</span>}</div>
          </div>
          {club.description && <p>{club.description}</p>}
          <span className="club-card-cta">View club </span>
        </Link>)}
      </div> : <section className="club-panel"><h2>No matching clubs</h2><p>Try another search or category.</p><button className="club-button" type="button" onClick={() => { setSearch(""); setCategory(""); }}>Clear filters</button></section>}
    </main>
  );
}
