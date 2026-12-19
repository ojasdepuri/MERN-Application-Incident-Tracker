import { useState } from "react";
import { BrowserRouter, Link, NavLink, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./hooks/AuthContext";
import Dashboard from "./pages/Dashboard";
import IncidentList from "./pages/IncidentList";
import IncidentDetail from "./pages/IncidentDetail";
import NewIncident from "./pages/NewIncident";
import AuthPage from "./pages/AuthPage";
import "./styles.css";

function NotFound() {
  return <section className="panel not-found"><h1>Page not found</h1><Link to="/">Return to dashboard</Link></section>;
}

function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLogoutError("");
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(error.response?.data?.message || "Unable to sign out. Please try again.");
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/"><span className="brand-mark">I</span><span>Incident<span className="brand-light">Tracker</span></span></Link>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/incidents">Incidents</NavLink>
        </nav>
        <div className="topbar-account">
          <span className="online-dot" />
          <span className="account-name">{user?.name}</span>
          <button className="sign-out-button" onClick={handleLogout}>Sign out</button>
        </div>
      </header>
      <main className="main-content">
        {logoutError && <div className="alert alert-error" role="alert">{logoutError}</div>}
        <Outlet />
      </main>
      <footer className="footer">Incident Tracker <span>·</span> Keep systems reliable</footer>
    </div>
  );
}

function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p className="state-message auth-loading">Restoring your session…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="register" />} />
          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="incidents" element={<IncidentList />} />
              <Route path="incidents/new" element={<NewIncident />} />
              <Route path="incidents/:id/edit" element={<NewIncident />} />
              <Route path="incidents/:id" element={<IncidentDetail />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
