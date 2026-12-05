import { useState } from "react";
import { Shield, KeyRound, Save } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { logActivity } from "../../lib/audit";
import { PageHeader, Card, Input, Button, Badge } from "../../components/ui/UiPrimitives";

export default function StaffProfilePage() {
  const { user, profile, staffMember, role, permissions, refreshAuth } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState("");

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg("");
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim() || null,
          phone: phone.trim() || null,
        })
        .eq("id", user.id);
      if (error) throw error;

      await logActivity({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: role,
        action: "update_own_profile",
        entityType: "profile",
        entityId: user.id,
      });

      await refreshAuth();
      setProfileMsg("Profile updated successfully.");
    } catch (err) {
      setProfileMsg(err.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg("");
    if (newPassword.length < 8) {
      return setPasswordMsg("Password must be at least 8 characters.");
    }
    if (newPassword !== confirmPassword) {
      return setPasswordMsg("Passwords do not match.");
    }

    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      await logActivity({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: role,
        action: "change_own_password",
        entityType: "profile",
        entityId: user.id,
      });

      setNewPassword("");
      setConfirmPassword("");
      setPasswordMsg("Password updated successfully.");
    } catch (err) {
      setPasswordMsg(err.message || "Failed to update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="My Staff Profile"
        description="Update your personal contact details, change your password, and review your assigned permissions."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <h2 className="mb-4 font-display text-base font-bold text-text-primary">
            Personal Information
          </h2>
          <form onSubmit={saveProfile} className="space-y-4">
            <Input
              id="sp-email"
              label="Work Email (read-only)"
              value={user?.email || ""}
              disabled
            />
            <Input
              id="sp-name"
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
            />
            <Input
              id="sp-phone"
              label="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
            />
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-bg-elevated p-3.5 text-xs sm:grid-cols-3">
              <div>
                <p className="text-text-muted">Assigned Role</p>
                <p className="mt-0.5 font-semibold capitalize text-info">
                  {role?.replace(/_/g, " ")}
                </p>
              </div>
              <div>
                <p className="text-text-muted">Department</p>
                <p className="mt-0.5 font-semibold text-text-primary">
                  {staffMember?.department || "General"}
                </p>
              </div>
              <div>
                <p className="text-text-muted">Account Status</p>
                <p className="mt-0.5 font-semibold capitalize text-success">
                  {staffMember?.status || "active"}
                </p>
              </div>
            </div>
            {profileMsg && <p className="text-xs font-medium text-info">{profileMsg}</p>}
            <Button type="submit" disabled={savingProfile}>
              <Save className="h-4 w-4" />
              {savingProfile ? "Saving..." : "Save Profile"}
            </Button>
          </form>
        </Card>

        <div className="space-y-6 lg:col-span-6">
          <Card>
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold text-text-primary">
              <KeyRound className="h-4 w-4 text-info" /> Change Password
            </h2>
            <form onSubmit={changePassword} className="space-y-4">
              <Input
                id="sp-new-pw"
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
              <Input
                id="sp-conf-pw"
                label="Confirm New Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
              />
              {passwordMsg && <p className="text-xs font-medium text-info">{passwordMsg}</p>}
              <Button type="submit" variant="secondary" disabled={savingPassword}>
                {savingPassword ? "Updating..." : "Update Password"}
              </Button>
            </form>
          </Card>

          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-text-primary">
              <Shield className="h-4 w-4 text-success" /> Effective Permissions ({permissions.length})
            </h2>
            <p className="mb-3 text-xs text-text-secondary">
              Managed by administrators. Role and permission overrides are enforced at the database level.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {permissions.map((code) => (
                <Badge key={code} tone="info">
                  {code}
                </Badge>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
