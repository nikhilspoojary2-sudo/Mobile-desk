import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { ROLE_DEFAULT_PERMISSIONS } from "../lib/permissions";
import { getAppUrl } from "../lib/config";

const AuthContext = createContext(null);

export const ROLE_HIERARCHY = {
  super_admin: 5,
  admin: 4,
  manager: 3,
  order_manager: 2,
  support_staff: 1,
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [staffMember, setStaffMember] = useState(null);
  const [profile, setProfile] = useState(null);
  const [permissionMap, setPermissionMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const loadUserContext = useCallback(async (currentSession) => {
    if (!currentSession?.user) {
      setStaffMember(null);
      setProfile(null);
      setPermissionMap({});
      setAuthError(null);
      setLoading(false);
      return;
    }

    try {
      const [{ data: prof }, { data: staff }] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .eq("id", currentSession.user.id)
          .maybeSingle(),
        supabase
          .from("staff_members")
          .select("*")
          .eq("profile_id", currentSession.user.id)
          .maybeSingle(),
      ]);

      const activeStaff =
        staff &&
        staff.is_active &&
        (staff.status ? staff.status === "active" : true) &&
        (prof?.account_type ? prof.account_type === "staff" : true)
          ? staff
          : null;

      setProfile(prof ?? null);
      setStaffMember(activeStaff);

      if (activeStaff) {
        const { data: rpcPerms, error: rpcErr } = await supabase.rpc("get_my_permissions");
        if (!rpcErr && Array.isArray(rpcPerms)) {
          const nextMap = {};
          for (const row of rpcPerms) {
            if (row?.permission_code) nextMap[row.permission_code] = row.source || "role";
          }
          setPermissionMap(nextMap);
        } else {
          // Graceful fallback if Phase 3 SQL has not been applied yet
          const fallbackCodes = ROLE_DEFAULT_PERMISSIONS[activeStaff.role] || [];
          const nextMap = {};
          for (const code of fallbackCodes) nextMap[code] = "role";
          setPermissionMap(nextMap);
        }
      } else {
        setPermissionMap({});
      }

      setAuthError(null);
    } catch (err) {
      setAuthError(err.message || "Failed to load account.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      loadUserContext(data.session ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      loadUserContext(nextSession ?? null);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadUserContext]);

  const signIn = async (email, password) => {
    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const signUp = async (email, password, fullName) => {
    setAuthError(null);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${getAppUrl()}/auth`,
        data: { full_name: fullName },
      },
    });
    if (error) throw error;
    return data;
  };

  const signInWithGoogle = async (redirectPath = "/account") => {
    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${getAppUrl()}${redirectPath}`,
      },
    });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setStaffMember(null);
    setProfile(null);
    setPermissionMap({});
  };

  const hasRole = useCallback(
    (allowedRoles) => {
      if (!staffMember?.is_active) return false;
      if (staffMember.role === "super_admin") return true;
      return allowedRoles.includes(staffMember.role);
    },
    [staffMember]
  );

  const hasPermission = useCallback(
    (required) => {
      if (!staffMember?.is_active) return false;
      if (staffMember.role === "super_admin") return true;
      if (!required) return true;
      if (Array.isArray(required)) {
        return required.some((code) => Boolean(permissionMap[code]));
      }
      return Boolean(permissionMap[required]);
    },
    [staffMember, permissionMap]
  );

  const permissions = useMemo(() => Object.keys(permissionMap), [permissionMap]);

  const refreshAuth = useCallback(async () => {
    await loadUserContext(session);
  }, [loadUserContext, session]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        staffMember,
        isStaff: Boolean(staffMember?.is_active),
        role: staffMember?.role ?? null,
        permissions,
        permissionMap,
        loading,
        authError,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
        hasRole,
        hasPermission,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
