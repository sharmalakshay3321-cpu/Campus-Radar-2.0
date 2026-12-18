import useCrewCalls from "./useCrewCalls";
import FeatureBanner from "../../components/FeatureBanner";
import { Plus } from "lucide-react";

import { useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";

import { getCrewCallId } from "../../utils/storage";
import "./CrewCallsPage.css";
import crewCallsBanner from "../../assets/crew-courtyard.jpg";

import { CREW_CATEGORIES, remainingOpenings } from "./crewCallStorage";

import { getPublicIdentity } from "../profiles/avatars";
import CrewBookmark from "./CrewBookmark";

const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

/* ========================================
   CREW CALL CARD
======================================== */

function CrewCallCard({ call, applications, onOpen }) {
  const { categories, requiredSkills: skills, title, description, image } = call;
  const poster = getPublicIdentity(call.createdById, call.createdByType);
  const posterName = poster?.name || call.posterName;
  const openings = remainingOpenings(call, applications);
  const deadline = formatDate(call.deadline);

  return (
    <article className={image ? "crew-call-card" : "crew-call-card crew-call-card--text"}>
      {image && <div className="crew-call-card__art">
        <img src={image} alt="" className="crew-call-card__image" />
      </div>}

      <div className="crew-call-card__content">
        <div className="crew-call-card__categories">
          {categories.map((category, i) => (
            <span
              className="crew-call-card__category"
              key={`${category}-${i}`}
            >
              {category}
            </span>
          ))}
        </div>

        <h2 className="crew-call-card__title">
          <button type="button" onClick={() => onOpen(call)}>
            {title}
          </button>
        </h2>

        <p className="crew-call-card__description">
          {description ||
            "Open this listing to learn more about the opportunity."}
        </p>

        {skills.length > 0 && (
          <div className="crew-call-card__skills">
            {skills.slice(0, 4).map((skill, i) => (
              <span
                className="crew-call-card__skill"
                key={`${skill}-${i}`}
              >
                {skill}
              </span>
            ))}

            {skills.length > 4 && (
              <span className="crew-call-card__skill">
                +{skills.length - 4}
              </span>
            )}
          </div>
        )}

        <div className="crew-call-card__footer">
          <div className="crew-call-card__meta">
            {posterName && (
              <span>Posted by {poster?.to ? <Link to={poster.to}>{posterName}</Link> : posterName}</span>
            )}

            <strong className="crew-call-card__openings">{openings} {openings === 1 ? "opening" : "openings"}</strong>

            <CrewBookmark callId={getCrewCallId(call)} />
            {deadline && (
              <span>
                Deadline: {deadline}
              </span>
            )}
          </div>

          <button
            type="button"
            className="crew-call-card__open-button"
            onClick={() => onOpen(call)}
          >
            View details 
          </button>
        </div>
      </div>
    </article>
  );
}

/* ========================================
   CREW CALLS PAGE
======================================== */

export default function CrewCallsPage() {
  const navigate = useNavigate();
  const account = useOutletContext();

  const { calls, applications, error } = useCrewCalls();
  const [search, setSearch] = useState("");
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [sortOrder, setSortOrder] = useState("newest");

  const categories = ["All", ...CREW_CATEGORIES];
  const query = search.trim().toLowerCase();
  const filteredCalls = calls.filter(call => {
    if (call.status !== "active") return false;
    const matchesCategory = !selectedCategories.length || call.categories.some(category => selectedCategories.includes(category));
    const text = [call.title, call.description, ...call.categories, ...call.requiredSkills].join(" ").toLowerCase();
    return matchesCategory && text.includes(query);
  }).sort((a, b) => {
    const difference = (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
    return sortOrder === "newest" ? difference : -difference;
  });

  function toggleCategory(category) {
    if (category === "All") setSelectedCategories([]);
    else if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter(item => item !== category));
    } else {
      setSelectedCategories([...selectedCategories, category]);
    }
  }

  const openCall = (call) => {
    const id = getCrewCallId(call);

    if (id == null || id === "") return;

    navigate(`/crew-calls/${encodeURIComponent(String(id))}`);
  };

  return (
    <main className="crew-calls-page">
      <div className="crew-calls-page__banner-wrap">
        <FeatureBanner title="Crew Calls" tagline="Every idea needs a crew." image={crewCallsBanner} tone="crew" />
      </div>

      <section className="crew-calls-page__intro">
        <div>
          <p>
            Find teammates, share skills, and bring your next big
            idea to life.
          </p>
        </div>
        <Link
          to="/crew-calls/create"
          className="crew-calls-page__create-button"
        >
          <Plus size={18} aria-hidden="true" /> Create Crew Call
        </Link>
      </section>

      <section className="crew-calls-page__body">
        <div className="crew-calls-page__section-heading">
          <div>
            <h2>Explore Crew Calls</h2>
            {error && <p role="alert">{error}</p>}
            {account.userType === "student" && <Link className="crew-calls-page__applications-link" to="/crew-calls/my-applications">My Applications</Link>}

            <p>
              Good ideas grow when the right people come together.
            </p>
          </div>

          <span className="crew-calls-page__result-count">
            {filteredCalls.length}{" "}
            {filteredCalls.length === 1 ? "listing" : "listings"}
          </span>
        </div>

        <div className="crew-calls-page__toolbar">
          <label className="crew-calls-page__search">
            <span aria-hidden="true">⌕</span>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search teams, skills, categories..."
              aria-label="Search Crew Calls"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </label>

          <label className="crew-calls-page__sort">
            <span>Sort</span>

            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
        </div>

        <div
          className="crew-calls-page__filters"
          aria-label="Filter by category"
        >
          {categories.map((category) => (
            <button
              type="button"
              key={category}
              className="crew-calls-page__filter"
              aria-pressed={category === "All" ? !selectedCategories.length : selectedCategories.includes(category)}
              onClick={() => toggleCategory(category)}
            >
              {category === "All" ? "All categories" : category}
            </button>
          ))}
        </div>

        {filteredCalls.length > 0 ? (
          <div className="crew-calls-page__list">
            {filteredCalls.map((call, index) => (
              <CrewCallCard
                key={getCrewCallId(call) ?? index}
                call={call}
                applications={applications}
                onOpen={openCall}
              />
            ))}
          </div>
        ) : (
          <div className="crew-calls-page__empty">
            <h3>No Crew Calls found</h3>

            <p>
              {search || selectedCategories.length > 0
                ? "Try a different search or category."
                : "Be the first to share an opportunity with your campus."}
            </p>

            {(search || selectedCategories.length > 0) && (
              <button
                type="button"
                className="crew-calls-page__reset-button"
                onClick={() => {
                  setSearch("");
                  setSelectedCategories([]);
                }}
              >
                Clear filters
              </button>
            )}

            {!search && !selectedCategories.length && (
              <Link
                to="/crew-calls/create"
                className="crew-calls-page__create-button"
              >
                Create Crew Call
              </Link>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
