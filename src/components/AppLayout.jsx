import { useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bell, LogOut, Menu, X } from "lucide-react";
import IdentityImage from "../features/profiles/IdentityImage";
import { getAccountAvatar } from "../features/profiles/avatars";
import Sidebar from "../features/dashboard/Sidebar";
import {
  getCurrentUser, getUnreadNotifications, logoutUser,
  NOTIFICATIONS_CHANGE, SESSION_CHANGE,
} from "../utils/storage";
import "./AppLayout.css";
import { reconcileCrewCalls } from "../features/crew-calls/crewCallStorage";

function SignedInLayout({ account }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [crewError, setCrewError] = useState("");
  const menuButton = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [unread, setUnread] = useState(() => getUnreadNotifications(account.id, account.userType));

  useEffect(() => {
    function updateUnread() {
      setUnread(getUnreadNotifications(account.id, account.userType));
    }

    window.addEventListener("storage", updateUnread);
    window.addEventListener(NOTIFICATIONS_CHANGE, updateUnread);
    return () => {
      window.removeEventListener("storage", updateUnread);
      window.removeEventListener(NOTIFICATIONS_CHANGE, updateUnread);
    };
  }, [account.id, account.userType]);

  useEffect(() => {
    function refreshCrewCalls() {
      try {
        reconcileCrewCalls();
        setCrewError("");
      } catch {
        setCrewError("Some Crew Calls updates could not be saved.");
      }
    }
    refreshCrewCalls();
    window.addEventListener("focus", refreshCrewCalls);
    window.addEventListener("storage", refreshCrewCalls);
    return () => {
      window.removeEventListener("focus", refreshCrewCalls);
      window.removeEventListener("storage", refreshCrewCalls);
    };
  }, [pathname]);

  function handleMenuKey(event) {
    if (menuOpen && event.key === "Escape") {
      setMenuOpen(false);
      menuButton.current?.focus();
    }
  }

  function handleLogout() {
    try {
      logoutUser();
      navigate("/login-selection", { replace: true });
    } catch {
      setLogoutError("Could not sign out. Please try again.");
    }
  }

  return (
    <div className="app-shell" onKeyDown={handleMenuKey}>
      <a className="app-shell__skip" href="#app-content">Skip to content</a>
      <header className="app-shell__header">
        <button
          ref={menuButton}
          className="app-shell__menu app-shell__control"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          type="button"
          aria-controls="app-navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          <span className="app-shell__control-label">Menu</span>
        </button>
        <Link className="app-shell__brand" to="/dashboard" onClick={() => setMenuOpen(false)}>
          {account.userType === "club" && <IdentityImage name={account.name} source={getAccountAvatar(account)} className="app-shell__club-mark" />}
          Campus Radar
        </Link>
        <div className="app-shell__actions">
          <Link className="app-shell__control app-shell__notifications" to="/notifications"
            aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"} title="Notifications"
            onClick={() => setMenuOpen(false)}>
            <Bell size={17} aria-hidden="true" />
            {unread > 0 && <span className="app-shell__count" aria-hidden="true">{unread}</span>}
          </Link>
          <button className="app-shell__control" type="button" aria-label="Log out" onClick={handleLogout}>
            <LogOut size={17} aria-hidden="true" />
            <span className="app-shell__control-label">Log out</span>
          </button>
        </div>
        {logoutError && <p role="alert">{logoutError}</p>}
      </header>
      <div id="app-navigation" className={menuOpen ? "app-shell__navigation is-open" : "app-shell__navigation"}>
        <Sidebar account={account} onClose={() => setMenuOpen(false)} />
      </div>
      <div id="app-content" className="app-shell__content" tabIndex={-1}>
        {crewError && <p role="alert">{crewError}</p>}
        <Outlet context={account} />
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [account, setAccount] = useState(getCurrentUser);

  useEffect(() => {
    function updateAccount() {
      setAccount(getCurrentUser());
    }

    window.addEventListener(SESSION_CHANGE, updateAccount);
    window.addEventListener("storage", updateAccount);
    return () => {
      window.removeEventListener(SESSION_CHANGE, updateAccount);
      window.removeEventListener("storage", updateAccount);
    };
  }, []);

  if (!account) return <Navigate to="/login-selection" replace />;

  return <SignedInLayout key={`${account.userType}-${account.id}`} account={account} />;
}
