import { lazy, Suspense } from "react";
import { Routes, Route, Link, Navigate, useOutletContext } from "react-router-dom";

import RouteErrorBoundary from "./components/RouteErrorBoundary";

// Landing
import LandingPage from "./features/landing/LandingPage";

// Authentication
const LoginSelection = lazy(() => import("./features/auth/LoginSelection"));
const StudentLogin = lazy(() => import("./features/auth/StudentLogin"));
const StudentSignup = lazy(() => import("./features/auth/StudentSignup"));
const ClubLogin = lazy(() => import("./features/auth/ClubLogin"));
const ClubSignup = lazy(() => import("./features/auth/ClubSignup"));

// Dashboard
const Dashboard = lazy(() => import("./features/dashboard/Dashboard"));

// Events
const EventsPage = lazy(() => import("./features/events/EventsPage"));
const CreateEventPage = lazy(() => import("./features/events/CreateEventPage"));
const EventDetailsPage = lazy(() => import("./features/events/EventDetail"));

const MyCrewApplications = lazy(() => import("./features/crew-calls/MyCrewApplications"));
const NotificationsPage = lazy(() => import("./features/notifications/NotificationsPage"));

// Crew Calls
const CrewCallsPage = lazy(() => import("./features/crew-calls/CrewCallsPage"));
const CreateCrewCall = lazy(() => import("./features/crew-calls/CreateCrewCall"));
const CrewCallDetail = lazy(() => import("./features/crew-calls/CrewCallDetail"));
const CrewCallApplications = lazy(() => import("./features/crew-calls/CrewCallApplications"));

// Gather
const GatherPage = lazy(() => import("./features/gather/GatherPage"));
const GatherCreatePage = lazy(() => import("./features/gather/GatherCreatePage"));
const GatherDetailPage = lazy(() => import("./features/gather/GatherDetailPage"));

// Clubs
const ClubPage = lazy(() => import("./features/clubs/ClubPages"));
const ClubDetailsPage = lazy(() => import("./features/clubs/Clubdetailspage"));

// Profile, Your Space, and Settings
const ProfilePage = lazy(() => import("./features/profiles/ProfilePage"));
const WorkspacePage = lazy(() => import("./features/space/WorkspacePage"));
const SettingsPage = lazy(() => import("./features/settings/SettingsPage"));
const AppLayout = lazy(() => import("./components/AppLayout"));
const ClubEditPage = lazy(() => import("./features/clubs/ClubEditPage"));

function NotFound() {
  return (
    <main style={{ padding: "40px", fontFamily: "sans-serif" }}>
      <h1>Page not found</h1>
      <p>The page you requested does not exist.</p>
      <Link to="/">Return to Home</Link>
    </main>
  );
}

function ClubEventCreate() {
  const account = useOutletContext();
  return account.userType === "club" ? <CreateEventPage /> : <Navigate to="/events" replace />;
}

export default function App() {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={<p className="route-loading" role="status">Loading Campus Radar…</p>}>
        <Routes>
          {/* Landing and Authentication */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login-selection" element={<LoginSelection />} />
          <Route path="/login/student" element={<StudentLogin />} />
          <Route path="/signup/student" element={<StudentSignup />} />
          <Route path="/login/club" element={<ClubLogin />} />
          <Route path="/signup/club" element={<ClubSignup />} />

          <Route element={<AppLayout />}>
            {/* Dashboard */}
            <Route path="/dashboard" element={<Dashboard />} />

            {/* Events */}
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/create" element={<ClubEventCreate />} />
            <Route path="/events/:eventId" element={<EventDetailsPage />} />
            <Route path="/events/:eventId/edit" element={<ClubEventCreate />} />

            {/* Crew Calls */}
            <Route path="/crew-calls" element={<CrewCallsPage />} />
            <Route path="/crew-calls/create" element={<CreateCrewCall />} />
            <Route path="/crew-calls/:callId/edit" element={<CreateCrewCall />} />
            <Route path="/crew-calls/my-applications" element={<MyCrewApplications />} />

            <Route
              path="/crew-calls/:callId/applications"
              element={<CrewCallApplications />}
            />

            <Route
              path="/crew-calls/:callId"
              element={<CrewCallDetail />}
            />

            {/* Gather */}
            <Route path="/gather" element={<GatherPage />} />
            <Route path="/gather/create" element={<GatherCreatePage />} />
            <Route path="/gather/:postId/edit" element={<GatherCreatePage />} />
            <Route path="/gather/:postId" element={<GatherDetailPage />} />

            {/* Clubs */}
            <Route path="/clubs" element={<ClubPage />} />
            <Route path="/clubs/:clubId" element={<ClubDetailsPage />} />
            <Route
              path="/clubs/:clubId/edit"
              element={<ClubEditPage />}
            />

            {/* Profile */}
            <Route path="/profile" element={<ProfilePage />} />

            {/* Your Space */}
            <Route path="/my-posts" element={<WorkspacePage key="posts" page="posts" />} />
            <Route path="/saved" element={<WorkspacePage key="saved" page="saved" />} />
            <Route path="/archive" element={<WorkspacePage key="archive" page="archive" />} />

            {/* Settings */}
            <Route path="/settings" element={<SettingsPage />} />

            {/* Inbox and public student profiles */}
            <Route
              path="/notifications"
              element={<NotificationsPage />}
            />
            <Route
              path="/users/:userId"
              element={<ProfilePage />}
            />

          </Route>

          {/* Unknown URLs */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
}
