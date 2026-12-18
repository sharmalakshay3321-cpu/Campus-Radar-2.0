import { Fragment, useEffect, useRef } from "react";
import { CalendarDays, MessageCircle, UsersRound, Flag } from "lucide-react";
import { Link } from "react-router-dom";
import { getCurrentUser } from "../../utils/storage";
import "./LandingPage.css";

import logo from "../../assets/logo.webp";
import seatedMascots from "../../assets/dashboard/campus-mascots.webp";
import campusMascots from "../../assets/landing-mascot-selfie.webp";
import eventsMascot from "../../assets/Event guy hero page pose.webp";
import gatherMascot from "../../assets/Gather girl hero page pose.webp";
import crewMascot from "../../assets/Crew calls girl hero page pose.webp";
import clubsMascot from "../../assets/L&F guy hero page pose.webp";

const features = [
  {
    id: "events",
    name: "Events",
    icon: CalendarDays,
    heading: "Find your next campus moment.",
    description:
      "Discover events, activities, workshops, competitions and the things worth showing up for.",
    action: "See what's happening",
    image: eventsMascot,
    imageAlt: "Events mascot",
    className: "cr-feature--events",
    href: "/events",
  },
  {
    id: "gather",
    name: "Gather",
    icon: MessageCircle,
    heading: "Ask. Discuss. Share.",
    description:
      "A campus conversation for questions, opinions, ideas, polls and the thoughts you don't want to keep to yourself.",
    action: "Join the conversation",
    image: gatherMascot,
    imageAlt: "Gather mascot",
    className: "cr-feature--gather",
    href: "/gather",
  },
  {
    id: "crew-calls",
    name: "Crew Calls",
    icon: UsersRound,
    heading: "Every idea needs a crew.",
    description:
      "Find students with the skills, interests and energy to turn a 'what if?' into something real.",
    action: "Find your people",
    image: crewMascot,
    imageAlt: "Crew Calls mascot",
    className: "cr-feature--crew",
    href: "/crew-calls",
  },
  {
    id: "clubs",
    name: "Clubs",
    icon: Flag,
    heading: "Find your kind of people.",
    description:
      "Explore campus clubs, discover shared interests and find a community where you belong.",
    action: "Explore clubs",
    image: clubsMascot,
    imageAlt: "Clubs mascot",
    className: "cr-feature--clubs",
    href: "/clubs",
  },
];

const bridges = [
  ["Different corners of campus.", "One place to find them."],
  ["Have an idea?", "Don't build it alone."],
  ["Find your people.", "Find your place."],
];

function LandingPage() {
  const signedIn = Boolean(getCurrentUser());
  const featuresSection = useRef(null);

  useEffect(() => {
    const section = featuresSection.current;
    if (!section || !("IntersectionObserver" in window)) return;

    const items = section.querySelectorAll(".cr-feature, .cr-bridge");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("cr-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });

    items.forEach((card) => observer.observe(card));
    section.classList.add("cr-observing");

    return () => {
      observer.disconnect();
      section.classList.remove("cr-observing");
    };
  }, []);

  return (
    <div className="campus-radar-landing" id="top">
      <header className="cr-header">
        <nav className="cr-nav" aria-label="Main navigation">
          <a className="cr-logo-slot" href="#top" aria-label="Campus Radar home">
            <img src={logo} alt="" width="78" height="64" />
          </a>

          <div className="cr-nav-links">
            {features.map((feature) => (
              <a href={`#${feature.id}`} key={feature.id}>{feature.name}</a>
            ))}
          </div>

          <Link className="cr-login-link" to={signedIn ? "/dashboard" : "/login-selection"}>
            {signedIn ? "Dashboard" : "Log in"}
          </Link>
        </nav>
      </header>

      <main>
        <section className="cr-hero" aria-labelledby="cr-hero-title">
          <p className="cr-eyebrow">Your campus, connected.</p>

          <h1 className="cr-hero-title" id="cr-hero-title">
            Discover. <em>Connect.</em>{" "}
            <span>Be part of it.</span>
          </h1>

          <p className="cr-hero-description">
            One place for the moments, conversations, people and little
            discoveries that make campus feel like yours.
          </p>

          <div className="cr-hero-actions">
            {signedIn ? (
              <>
                <Link className="cr-button cr-button--dark" to="/dashboard">Open Campus Radar</Link>
                <Link className="cr-button" to="/events">See what's happening</Link>
              </>
            ) : (
              <>
                <a className="cr-button cr-button--dark" href="#features">Explore Campus Radar</a>
                <a className="cr-button" href="#events">See what's happening</a>
              </>
            )}
          </div>

          <div className="cr-hero-notes" aria-hidden="true">
            {features.map(({ id, name, icon: Icon }) => (
              <span key={id} className={`cr-hero-note cr-hero-note--${id}`}>
                <Icon size={24} strokeWidth={1.7} />
                {name}
              </span>
            ))}
          </div>

          <div className="cr-hero-art">
            <img
              src={campusMascots}
              alt="The four Campus Radar mascots standing shoulder to shoulder, smiling at the camera"
              width="1774"
              height="887"
              fetchPriority="high"
            />
          </div>
        </section>

        <section className="cr-features-section" id="features" aria-labelledby="cr-features-title" ref={featuresSection}>
          <header className="cr-features-intro">
            <h2 id="cr-features-title">Four ways to find your place.</h2>
            <p>Find an event, join a conversation, build a crew, or meet a campus club.</p>
          </header>

          {features.map((feature, index) => (
            <Fragment key={feature.id}>
              <article id={feature.id} className={`cr-feature ${feature.className}`}>
                <div className="cr-feature-copy">
                  <p className="cr-feature-label">{feature.name}</p>
                  <h3>{feature.heading}</h3>
                  <p className="cr-feature-description">{feature.description}</p>

                  <Link
                    className="cr-feature-link"
                    to={signedIn ? feature.href : "/login-selection"}
                    aria-label={`${feature.action} — ${feature.name}`}
                  >
                    {feature.action}
                    
                  </Link>
                </div>

                <div className="cr-feature-image">
                  <img src={feature.image} alt={feature.imageAlt} loading="lazy" />
                </div>
              </article>

              {bridges[index] && (
                <div className="cr-bridge">
                  <p>{bridges[index][0]}<span>{bridges[index][1]}</span></p>
                </div>
              )}
            </Fragment>
          ))}
        </section>

        <section className="cr-final" aria-labelledby="cr-final-title">
          <div className="cr-final-content">
            <h2 id="cr-final-title">The best part of campus is the people you meet.</h2>
            <p>A chat after class can turn into a new friendship, a shared idea, or something you build together.</p>
            <div className="cr-final-actions">
              {signedIn ? (
                <Link className="cr-button cr-button--dark" to="/dashboard">Open Campus Radar</Link>
              ) : (
                <>
                  <Link className="cr-button cr-button--dark" to="/signup/student">Sign up as a student</Link>
                  <Link className="cr-button" to="/signup/club">Register a club</Link>
                </>
              )}
            </div>
          </div>
          <div className="cr-final-art">
            <img
              src={seatedMascots}
              alt="The four Campus Radar mascots sitting together on campus"
              width="1000"
              height="500"
              loading="lazy"
            />
          </div>
        </section>
      </main>

      <footer className="cr-footer">
        <div className="cr-footer-inner">
          <a className="cr-footer-brand" href="#top">
            <img src={logo} alt="" width="54" height="48" />
            <span>Campus Radar</span>
          </a>

          <nav className="cr-footer-nav" aria-label="Footer features">
            <h2>Explore</h2>
            {features.map(({ id, name }) => <a key={id} href={`#${id}`}>{name}</a>)}
          </nav>

          <nav className="cr-footer-nav" aria-label="Footer account links">
            <h2>Account</h2>
            {signedIn ? (
              <Link to="/dashboard">Dashboard</Link>
            ) : (
              <>
                <Link to="/login-selection">Log in</Link>
                <Link to="/signup/student">Student signup</Link>
                <Link to="/signup/club">Club registration</Link>
              </>
            )}
          </nav>

          <div className="cr-footer-bottom">
            <span>© 2026 Campus Radar</span>
            <a href="#top">Back to top <span aria-hidden="true">↑</span></a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
