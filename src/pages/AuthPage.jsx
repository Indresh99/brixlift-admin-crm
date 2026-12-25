import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import MailOutlineRounded from "@mui/icons-material/MailOutlineRounded";
import LockOutlined from "@mui/icons-material/LockOutlined";
import PersonOutline from "@mui/icons-material/PersonOutlineRounded";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";
import IconButton from "@mui/material/IconButton";
import "./AuthPage.css";
import Button from "@mui/material/Button";
import { useState } from "react";
import { Link as RouterLink, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import logoRef from "../assets/rect-full-logo.png";

function AuthPage({ mode }) {
  const isSignup = mode === "signup";
  const { isAuthenticated, login, signup } = useAuth();
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={location.state?.from || "/"} replace />;
  }

  const updateField = (event) => {
    setError("");
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isSignup) {
        await signup(form);
      } else {
        await login({ email: form.email, password: form.password });
      }
    } catch (error) {
      const message =
        error.message ||
        (isSignup
          ? "Owner signup is available only before the first account exists."
          : "Invalid email or password.");
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth">
      <div className="auth-panel">
        <header><img src={logoRef} alt="BrixLift" /><span>Admin CRM</span></header>
        <form onSubmit={submit}>
          <h1>{isSignup ? "Create owner account" : "Welcome back"}</h1>
          <p>{isSignup ? "Set up the first account for your workspace." : "Sign in to your BrixLift workspace."}</p>
          {isSignup && (
            <>
              <label htmlFor="name">Full name</label>
              <div className="auth-field">
                <PersonOutline />
                <input id="name" name="name" autoComplete="name" placeholder="Your full name" value={form.name} onChange={updateField} required />
              </div>
            </>
          )}
          <label htmlFor="email">Email address</label>
          <div className="auth-field">
            <MailOutlineRounded />
            <input id="email" name="email" autoComplete="username" placeholder="you@company.com" type="email" value={form.email} onChange={updateField} required />
          </div>
          <label htmlFor="password">Password</label>
          <div className="auth-field">
            <LockOutlined />
            <input id="password" name="password" autoComplete={isSignup ? "new-password" : "current-password"}
              placeholder={isSignup ? "Create a password" : "Enter your password"} type={visible ? "text" : "password"}
              value={form.password} onChange={updateField} required />
            <IconButton type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>
              {visible ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
            </IconButton>
          </div>
          {error && <div role="alert">{error}</div>}
          <Button fullWidth type="submit" variant="contained" disabled={submitting} endIcon={<ArrowForwardRounded />}
            sx={{ mt: 3.5, height: 52, fontSize: 16, bgcolor: "#d43f0e", "&:hover": { bgcolor: "#c83a0c" } }}>
            {submitting ? "Please wait…" : isSignup ? "Create account" : "Sign in"}
          </Button>
          <div className="auth-switch">
            {isSignup ? "Already have an account?" : "First time setting up BrixLift?"}{" "}
            <RouterLink state={location.state} to={isSignup ? "/login" : "/signup"}>
              {isSignup ? "Sign in" : "Create owner account"}
            </RouterLink>
          </div>
        </form>
        <footer>© {new Date().getFullYear()} BrixLift</footer>
      </div>
      <div className="auth-art" aria-hidden="true" />
    </main>
  );
}

export default AuthPage;
