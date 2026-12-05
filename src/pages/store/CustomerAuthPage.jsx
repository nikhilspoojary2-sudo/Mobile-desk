import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function CustomerAuthPage() {
  const { user, signIn, signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      if (mode === "login") {
        await signIn(email.trim(), password);
        navigate("/account");
      } else {
        await signUp(email.trim(), password, fullName.trim());
        setMessage("Account created! Check your email if confirmation is enabled, or sign in.");
        setMode("login");
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md px-4 py-14">
      <div className="w-full rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-text-primary">
          {mode === "login" ? "Sign In to Mobiledesk" : "Create Your Account"}
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          {mode === "login"
            ? "Access your orders, saved addresses, and wishlist."
            : "Register for faster checkout and live order tracking."}
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-4 rounded-xl border border-success/40 bg-success/10 p-3 text-sm text-success">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === "register" && (
            <div>
              <label htmlFor="c-name" className="mb-1.5 block text-xs font-medium text-text-secondary">
                Full Name
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary"
                placeholder="Aarav Sharma"
              />
            </div>
          )}

          <div>
            <label htmlFor="c-email" className="mb-1.5 block text-xs font-medium text-text-secondary">
              Email Address
            </label>
            <input
              id="c-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="c-pass" className="mb-1.5 block text-xs font-medium text-text-secondary">
              Password
            </label>
            <input
              id="c-pass"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] w-full rounded-full bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <div className="my-5 flex items-center">
          <div className="flex-grow border-t border-border" />
          <span className="mx-3 text-xs uppercase text-text-muted">or</span>
          <div className="flex-grow border-t border-border" />
        </div>

        <button
          type="button"
          onClick={() => signInWithGoogle("/account").catch((e) => setError(e.message))}
          className="min-h-[44px] w-full rounded-full border border-border bg-bg-elevated px-6 text-sm font-semibold text-text-primary hover:border-border-strong"
        >
          Continue with Google
        </button>

        <p className="mt-6 text-center text-sm text-text-secondary">
          {mode === "login" ? "New to Mobiledesk?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "register" : "login")}
            className="font-semibold text-info hover:underline"
          >
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}
