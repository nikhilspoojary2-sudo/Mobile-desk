import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Briefcase } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { isSupabaseConfigured } from "../../lib/supabase";
import { Button, Input } from "../../components/ui/UiPrimitives";

export default function StaffLoginPage() {
  const { user, profile, staffMember, loading, authError, signIn, signOut } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isVerifiedStaff =
    Boolean(user) &&
    Boolean(staffMember?.is_active) &&
    (staffMember?.status ? staffMember.status === "active" : true) &&
    (profile?.account_type ? profile.account_type === "staff" : true);

  if (!loading && isVerifiedStaff) {
    return <Navigate to="/staff" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      setError(err.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-[380px] w-[520px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(40,100,240,0.2)_0%,transparent_70%)] blur-2xl"
      />
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white">
            <Briefcase className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-xl font-bold text-text-primary">
              Mobiledesk Staff Portal
            </h1>
            <p className="text-xs text-text-secondary">
              Fulfillment, Inventory &amp; Customer Support Operations
            </p>
          </div>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-5 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-xs text-warning">
            Supabase environment variables are not configured yet.
          </div>
        )}

        {(error || authError || (user && !loading && !isVerifiedStaff)) && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-danger/40 bg-danger/10 p-3.5 text-sm text-danger"
          >
            {error ||
              authError ||
              "Your account does not have an active staff profile (account_type = 'staff', status = 'active')."}
            {user && !isVerifiedStaff && (
              <button
                type="button"
                onClick={signOut}
                className="mt-2 block text-xs font-semibold underline"
              >
                Sign out and switch account
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="staff-login-email"
            label="Staff Email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="staff@mobiledesk.in"
          />

          <Input
            id="staff-login-password"
            label="Password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? "Verifying staff access..." : "Sign In to Staff Portal"}
          </Button>
        </form>
      </div>
    </div>
  );
}
