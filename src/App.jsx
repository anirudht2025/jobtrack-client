import { lazy, Suspense } from "react";
import { useSelector } from "react-redux";
import { Navigate, Route, Routes } from "react-router";
import AppLayout from "./layouts/AppLayout";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProfilePage from "./pages/ProfilePage";
import NewApplicationPage from "./pages/NewApplicationPage";
import ApplicationsPage from "./pages/ApplicationsPage";
import EditApplicationPage from "./pages/EditApplicationPage";

const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const InsightsPage = lazy(() => import("./pages/InsightsPage"));
const CalendarPage = lazy(() => import("./pages/CalendarPage"));

function HomeRoute() {
  const authStatus = useSelector((state) => state.auth.status);

  if (authStatus === "checking") {
    return (
      <>
        <p className="mt-6 text-sm text-app-muted" role="status" aria-live="polite">
          Restoring your session. The server may take up to a minute to wake after inactivity.
        </p>
        <HomePage />
      </>
    );
  }

  if (authStatus === "authenticated") {
    return <Navigate to="/dashboard" replace />;
  }

  return <HomePage />;
}

function RequireAuth({ children }) {
  const authStatus = useSelector((state) => state.auth.status);

  if (authStatus === "checking") {
    return (
      <p className="text-sm text-app-muted" role="status" aria-live="polite">
        Checking your session…
      </p>
    );
  }

  if (authStatus === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <Suspense
                fallback={
                  <p className="text-sm text-app-muted" role="status">
                    Loading dashboard…
                  </p>
                }
              >
                <DashboardPage />
              </Suspense>
            </RequireAuth>
          }
        />
        <Route
          path="/insights"
          element={
            <RequireAuth>
              <Suspense
                fallback={
                  <p className="text-sm text-app-muted" role="status">
                    Loading insights…
                  </p>
                }
              >
                <InsightsPage />
              </Suspense>
            </RequireAuth>
          }
        />
        <Route
          path="/calendar"
          element={
            <RequireAuth>
              <Suspense
                fallback={
                  <p className="text-sm text-app-muted" role="status">
                    Loading calendar…
                  </p>
                }
              >
                <CalendarPage />
              </Suspense>
            </RequireAuth>
          }
        />
        <Route
          path="/applications/new"
          element={
            <RequireAuth>
              <NewApplicationPage />
            </RequireAuth>
          }
        />
        <Route
          path="/applications"
          element={
            <RequireAuth>
              <ApplicationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/applications/:applicationId/edit"
          element={
            <RequireAuth>
              <EditApplicationPage />
            </RequireAuth>
          }
        />
      </Route>
    </Routes>
  );
}

export default App;
