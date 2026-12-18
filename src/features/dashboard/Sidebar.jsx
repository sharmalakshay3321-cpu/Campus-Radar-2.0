
import { NavLink, Link } from "react-router-dom";
import {
  Home,
  CalendarDays,
  Users,
  Phone,
  MessageCircle,
  Bookmark,
  Archive,
  FileText,
  UserRound,
  Settings,
} from "lucide-react";

import "./Sidebar.css";
import IdentityImage from "../profiles/IdentityImage";
import { getAccountAvatar } from "../profiles/avatars";
import logo from "../../assets/logo.webp";

const navigationSections = [
  {
    title: "Main Menu",
    items: [
      { label: "Home", path: "/dashboard", icon: Home, end: true },
      { label: "Events", path: "/events", icon: CalendarDays },
      { label: "Crew Calls", path: "/crew-calls", icon: Phone },
      { label: "Gather", path: "/gather", icon: MessageCircle },
      { label: "Clubs", path: "/clubs", icon: Users },
    ],
  },
  {
    title: "Your Space",
    items: [
      { label: "My Posts", path: "/my-posts", icon: FileText, end: true },
      { label: "Saved", path: "/saved", icon: Bookmark, end: true },
      { label: "My Applications", path: "/crew-calls/my-applications", icon: FileText, studentOnly: true, end: true },
      { label: "Archive", path: "/archive", icon: Archive, end: true },
    ],
  },
  {
    title: "Account",
    items: [
      { label: "Profile", path: "/profile", icon: UserRound },
      { label: "Settings", path: "/settings", icon: Settings, end: true },
    ],
  },
];

export default function Sidebar({ account, onClose }) {
  const accountName = account.name;
  const accountLabel = account.userType === "club" ? "Club" : "Student";
  const avatar = getAccountAvatar(account);
  const sections = account.userType === "club"
    ? [...navigationSections, {
      title: "Club Tools",
      items: [{ label: "Create Event", path: "/events/create", icon: CalendarDays, end: true }],
    }]
    : navigationSections;

  return (
    <aside className="sidebar">
      {/* Brand */}
      <Link
        to="/dashboard"
        className="sidebar-brand"
        aria-label="Campus Radar home"
        onClick={onClose}
      >
        <img
          src={logo}
          alt="Campus Radar"
          className="sidebar-logo"
        />
      </Link>

      {/* Navigation */}
      <nav
        className="sidebar-navigation"
        aria-label="Main navigation"
      >
        {sections.map((section) => (
          <section
            className="sidebar-section"
            key={section.title}
          >
            <h2 className="sidebar-section-title">
              {section.title}
            </h2>

            <div className="sidebar-menu">
              {section.items.filter(item => !item.studentOnly || account.userType === "student").map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.end ?? false}
                    className={({ isActive }) =>
                      `sidebar-link${isActive ? " active" : ""}`
                    }
                    onClick={onClose}
                  >
                    <Icon
                      className="sidebar-icon"
                      size={21}
                      strokeWidth={1.8}
                    />
                    <span>{item.path === "/profile" && account.userType === "club" ? "Club Profile" : item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </section>
        ))}
      </nav>

      {/* Current account */}
      <Link
        to="/profile"
        className="sidebar-account"
        onClick={onClose}
        aria-label={`Open ${accountName}'s profile`}
      >
        <IdentityImage className="sidebar-avatar" name={accountName} source={avatar} />

        <div className="sidebar-account-info">
          <span className="sidebar-account-name">
            {accountName}
          </span>

          {accountLabel && (
            <span className="sidebar-account-type">
              {accountLabel}
            </span>
          )}
        </div>
      </Link>
    </aside>
  );
}
