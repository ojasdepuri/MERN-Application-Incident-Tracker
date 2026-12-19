import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/AuthContext";
import { getErrorMessage } from "../utils/format";

const taglines = [
  "From first alert to verified recovery.",
  "Turn noisy signals into clear next steps.",
  "Every service. Every incident. One calm view.",
];

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { user, loading, login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [taglineIndex, setTaglineIndex] = useState(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTaglineIndex((current) => (current + 1) % taglines.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  if (loading) return <p className="state-message auth-loading">Restoring your session…</p>;
  if (user) return <Navigate to="/" replace />;

  function handleChange(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const username = form.username.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)) {
      setError("Use 3–32 letters, numbers, dots, underscores, or hyphens.");
      return;
    }
    if (form.password.length < 8) {
      setError("Your password must be at least 8 characters.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const credentials = { username, password: form.password };
      if (isRegister) await register(credentials);
      else await login(credentials);
      navigate(location.state?.from?.pathname || "/", { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />
      <Link className="auth-brand" to="/">
        <span className="brand-mark">I</span>
        <span>Incident<span className="brand-light">Tracker</span></span>
      </Link>
      <section className="auth-card">
        <div className="auth-card-heading">
          <div className="auth-icon"><span className="online-dot" /></div>
          <p className="eyebrow">{isRegister ? "YOUR OPERATIONS WORKSPACE" : "WELCOME BACK"}</p>
          <h1>{isRegister ? "Create your account" : "Sign in to your workspace"}</h1>
          <p className="muted">
            {isRegister
              ? "Choose a username and make your team's signals easier to follow."
              : "Your team's incidents, service health, and recovery timeline in one place."}
          </p>
          <p className="auth-tagline" aria-live="polite" key={taglineIndex}>{taglines[taglineIndex]}</p>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <label className="form-field">
            <span>Username</span>
            <input
              autoComplete="username"
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="e.g. ojas.depuri"
              minLength={3}
              maxLength={32}
              required
            />
          </label>
          <label className="form-field">
            <span>Password</span>
            <input
              autoComplete={isRegister ? "new-password" : "current-password"}
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
              minLength={8}
              maxLength={72}
              required
            />
          </label>
          <button className="button button-primary auth-submit" type="submit" disabled={submitting || loading}>
            {submitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
            {!submitting && <span aria-hidden="true">→</span>}
          </button>
        </form>
        <p className="auth-switch">
          {isRegister ? "Already have an account?" : "New to Incident Tracker?"}{" "}
          <Link to={isRegister ? "/login" : "/signup"}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>
      <p className="auth-footer">Built for calmer on-call days <span>·</span> Incident Tracker</p>
    </main>
  );
}
