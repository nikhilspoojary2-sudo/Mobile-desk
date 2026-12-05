import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  UserCog,
  Shield,
  Sliders,
  BarChart3,
  ClipboardList,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from "lucide-react";
import { supabase, createEphemeralAuthClient } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../lib/audit";
import { formatDate } from "../lib/format";
import { STAFF_ROLES, PERMISSION_CATALOG } from "../lib/permissions";
import {
  PageHeader,
  Card,
  Button,
  Select,
  Input,
  Textarea,
  Badge,
  Modal,
  EmptyState,
} from "../components/ui/UiPrimitives";

const TABS = [
  { id: "directory", label: "Staff Directory", icon: UserCog },
  { id: "roles", label: "Role Matrix", icon: Shield },
  { id: "tasks", label: "Task Assignment", icon: ClipboardList },
  { id: "performance", label: "Performance & Logs", icon: BarChart3 },
];

export default function StaffPage() {
  const { user, role } = useAuth();
  const [activeTab, setActiveTab] = useState("directory");
  const [staff, setStaff] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [dbPermissions, setDbPermissions] = useState([]);
  const [dbRoles, setDbRoles] = useState([]);
  const [rolePerms, setRolePerms] = useState([]);
  const [userPerms, setUserPerms] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [perfSummary, setPerfSummary] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [logActorFilter, setLogActorFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  // Assign / Create staff modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [staffModalMode, setStaffModalMode] = useState("create"); // "create" | "existing"
  const [form, setForm] = useState({
    profile_id: "",
    full_name: "",
    email: "",
    password: "",
    phone: "",
    role: "support_staff",
    department: "",
    job_title: "",
  });
  const [staffFormMsg, setStaffFormMsg] = useState("");
  const [saving, setSaving] = useState(false);

  // Individual permission override modal
  const [overrideTarget, setOverrideTarget] = useState(null);
  const [overrideReason, setOverrideReason] = useState("");

  // Role matrix selection
  const [selectedRoleSlug, setSelectedRoleSlug] = useState("order_manager");

  // Task creation modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    assigned_to: "",
    priority: "medium",
    due_date: "",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [
        { data: s },
        { data: p },
        { data: perms },
        { data: rolesData },
        { data: rp },
        { data: up },
        { data: t },
        { data: logs },
      ] = await Promise.all([
        supabase
          .from("staff_members")
          .select("*, profiles(id, email, full_name, account_type)")
          .order("created_at", { ascending: false }),
        supabase.from("profiles").select("id, email, full_name, account_type").order("email"),
        supabase.from("permissions").select("*").order("module, code"),
        supabase.from("roles").select("*"),
        supabase.from("role_permissions").select("*"),
        supabase.from("user_permissions").select("*"),
        supabase
          .from("staff_tasks")
          .select("*, staff_members(id, role, profiles(full_name, email))")
          .order("created_at", { ascending: false })
          .limit(50),
        supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(80),
      ]);

      setStaff(s ?? []);
      setProfiles(p ?? []);
      setDbPermissions(perms ?? []);
      setDbRoles(rolesData ?? []);
      setRolePerms(rp ?? []);
      setUserPerms(up ?? []);
      setTasks(t ?? []);
      setActivityLogs(logs ?? []);

      const { data: perf, error: perfErr } = await supabase.rpc("get_staff_performance_summary", {
        p_days: 30,
      });
      if (!perfErr && Array.isArray(perf)) {
        setPerfSummary(perf);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const permByCode = useMemo(() => {
    const map = {};
    for (const p of dbPermissions) map[p.code] = p;
    return map;
  }, [dbPermissions]);

  const roleBySlug = useMemo(() => {
    const map = {};
    for (const r of dbRoles) map[r.slug] = r;
    return map;
  }, [dbRoles]);

  const assignStaff = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStaffFormMsg("");
    try {
      let targetProfileId = form.profile_id;

      if (staffModalMode === "create") {
        if (!form.email.trim() || !form.password || form.password.length < 8) {
          throw new Error("Please enter a valid email and a password of at least 8 characters.");
        }
        const ephemeral = createEphemeralAuthClient();
        const { data: signUpData, error: signUpErr } = await ephemeral.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: {
            data: {
              full_name: form.full_name.trim() || form.email.trim().split("@")[0],
            },
          },
        });
        if (signUpErr) throw signUpErr;
        if (!signUpData?.user?.id || signUpData.user.identities?.length === 0) {
          throw new Error(
            "An account with this email already exists. Switch to 'Assign Existing User' to grant them a staff role."
          );
        }
        targetProfileId = signUpData.user.id;

        // Wait briefly for handle_new_user() trigger to insert into public.profiles
        await new Promise((r) => setTimeout(r, 400));

        await supabase
          .from("profiles")
          .update({
            full_name: form.full_name.trim() || null,
            phone: form.phone.trim() || null,
            account_type: "staff",
          })
          .eq("id", targetProfileId);
      } else {
        if (!targetProfileId) throw new Error("Please select an existing user profile.");
        await supabase
          .from("profiles")
          .update({ account_type: "staff" })
          .eq("id", targetProfileId);
      }

      const { data, error } = await supabase
        .from("staff_members")
        .upsert(
          {
            profile_id: targetProfileId,
            role: form.role,
            department: form.department.trim() || null,
            job_title: form.job_title.trim() || null,
            is_active: true,
            status: "active",
            created_by: user?.id ?? null,
          },
          { onConflict: "profile_id" }
        )
        .select()
        .single();
      if (error) throw error;

      await logActivity({
        actorId: user?.id,
        actorEmail: user?.email,
        actorRole: role,
        action: staffModalMode === "create" ? "create_staff_account" : "assign_staff_role",
        entityType: "staff_member",
        entityId: data.id,
        details: { role: form.role, department: form.department.trim() || null },
      });
      setAssignModalOpen(false);
      loadData();
    } catch (err) {
      setStaffFormMsg(err.message || "Failed to create or assign staff.");
    } finally {
      setSaving(false);
    }
  };

  const updateRole = async (member, nextRole) => {
    const { error } = await supabase.from("staff_members").update({ role: nextRole }).eq("id", member.id);
    if (error) return alert(error.message);
    await logActivity({
      actorId: user?.id,
      actorEmail: user?.email,
      actorRole: role,
      action: "change_staff_role",
      entityType: "staff_member",
      entityId: member.id,
      details: { oldRole: member.role, newRole: nextRole },
    });
    loadData();
  };

  const toggleActive = async (member) => {
    const nextActive = !member.is_active;
    const { error } = await supabase
      .from("staff_members")
      .update({ is_active: nextActive, status: nextActive ? "active" : "inactive" })
      .eq("id", member.id);
    if (error) return alert(error.message);
    await logActivity({
      actorId: user?.id,
      actorEmail: user?.email,
      actorRole: role,
      action: nextActive ? "activate_staff" : "deactivate_staff",
      entityType: "staff_member",
      entityId: member.id,
    });
    loadData();
  };

  const setUserOverride = async (staffMemberId, permissionCode, mode) => {
    const perm = permByCode[permissionCode];
    if (!perm) {
      return alert("Permission not found in database. Run phase3_staff_migration.sql first.");
    }

    if (mode === "default") {
      const { error } = await supabase
        .from("user_permissions")
        .delete()
        .eq("staff_member_id", staffMemberId)
        .eq("permission_id", perm.id);
      if (error) return alert(error.message);
    } else {
      const granted = mode === "grant";
      const { error } = await supabase.from("user_permissions").upsert(
        {
          staff_member_id: staffMemberId,
          permission_id: perm.id,
          granted,
          granted_by: user?.id ?? null,
          reason: overrideReason.trim() || null,
        },
        { onConflict: "staff_member_id,permission_id" }
      );
      if (error) return alert(error.message);
    }

    await logActivity({
      actorId: user?.id,
      actorEmail: user?.email,
      actorRole: role,
      action: "update_staff_permission_override",
      entityType: "user_permissions",
      entityId: staffMemberId,
      details: { permission: permissionCode, mode, reason: overrideReason.trim() || null },
    });
    loadData();
  };

  const toggleRolePermission = async (roleSlug, permissionCode) => {
    if (roleSlug === "super_admin") return;
    const roleObj = roleBySlug[roleSlug];
    const permObj = permByCode[permissionCode];
    if (!roleObj || !permObj) {
      return alert("Role or permission missing. Ensure Phase 3 SQL migration has been executed.");
    }

    const exists = rolePerms.some(
      (rp) => rp.role_id === roleObj.id && rp.permission_id === permObj.id
    );

    if (exists) {
      const { error } = await supabase
        .from("role_permissions")
        .delete()
        .eq("role_id", roleObj.id)
        .eq("permission_id", permObj.id);
      if (error) return alert(error.message);
    } else {
      const { error } = await supabase
        .from("role_permissions")
        .insert({ role_id: roleObj.id, permission_id: permObj.id });
      if (error) return alert(error.message);
    }

    await logActivity({
      actorId: user?.id,
      actorEmail: user?.email,
      actorRole: role,
      action: exists ? "revoke_role_permission" : "grant_role_permission",
      entityType: "role_permissions",
      entityId: roleSlug,
      details: { permission: permissionCode },
    });
    loadData();
  };

  const createTask = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("staff_tasks")
        .insert({
          title: taskForm.title.trim(),
          description: taskForm.description.trim() || null,
          assigned_to: taskForm.assigned_to || null,
          assigned_by: user?.id ?? null,
          priority: taskForm.priority,
          due_date: taskForm.due_date ? new Date(taskForm.due_date).toISOString() : null,
        })
        .select()
        .single();
      if (error) throw error;

      if (taskForm.assigned_to) {
        await supabase.from("notifications").insert({
          type: "system",
          title: "New Task Assigned",
          message: taskForm.title.trim(),
          entity_type: "staff_task",
          entity_id: data.id,
          target_staff_id: taskForm.assigned_to,
        });
      }

      await logActivity({
        actorId: user?.id,
        actorEmail: user?.email,
        actorRole: role,
        action: "create_staff_task",
        entityType: "staff_task",
        entityId: data.id,
        details: { title: data.title, assigned_to: taskForm.assigned_to },
      });

      setTaskModalOpen(false);
      setTaskForm({ title: "", description: "", assigned_to: "", priority: "medium", due_date: "" });
      loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const groupedCatalog = useMemo(() => {
    const groups = {};
    for (const item of PERMISSION_CATALOG) {
      if (!groups[item.module]) groups[item.module] = [];
      groups[item.module].push(item);
    }
    return groups;
  }, []);

  const filteredLogs = useMemo(() => {
    if (logActorFilter === "all") return activityLogs;
    return activityLogs.filter((l) => l.actor_id === logActorFilter);
  }, [activityLogs, logActorFilter]);

  return (
    <div>
      <PageHeader
        title="Staff, Permissions & Operations"
        description="Manage staff accounts, role permission matrices, individual permission overrides, task assignments, and team performance."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setTaskForm({
                  title: "",
                  description: "",
                  assigned_to: staff[0]?.id || "",
                  priority: "medium",
                  due_date: "",
                });
                setTaskModalOpen(true);
              }}
            >
              <ClipboardList className="h-4 w-4" /> Assign Task
            </Button>
            <Button
              onClick={() => {
                setStaffFormMsg("");
                setStaffModalMode("create");
                setForm({
                  profile_id: profiles[0]?.id || "",
                  full_name: "",
                  email: "",
                  password: "",
                  phone: "",
                  role: "support_staff",
                  department: "",
                  job_title: "",
                });
                setAssignModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Add / Create Staff
            </Button>
          </div>
        }
      />

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
                active
                  ? "bg-accent text-white"
                  : "border border-border bg-surface text-text-secondary hover:text-text-primary"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <p className="text-sm text-text-muted">Loading staff &amp; permissions...</p>
      ) : (
        <>
          {/* TAB 1: DIRECTORY */}
          {activeTab === "directory" && (
            staff.length === 0 ? (
              <EmptyState
                icon={UserCog}
                title="No staff members found"
                description="Assign a staff role to an authenticated user profile."
              />
            ) : (
              <Card>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-xs uppercase text-text-muted">
                      <tr>
                        <th className="pb-3 pr-4">Staff Member</th>
                        <th className="pb-3 pr-4">Department / Title</th>
                        <th className="pb-3 pr-4">Role</th>
                        <th className="pb-3 pr-4">Overrides</th>
                        <th className="pb-3 pr-4">Status</th>
                        <th className="pb-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {staff.map((m) => {
                        const memberOverrides = userPerms.filter((up) => up.staff_member_id === m.id);
                        return (
                          <tr key={m.id}>
                            <td className="py-3 pr-4">
                              <p className="font-semibold text-text-primary">
                                {m.profiles?.full_name || "Staff"}
                              </p>
                              <p className="text-xs text-text-muted">{m.profiles?.email}</p>
                            </td>
                            <td className="py-3 pr-4 text-text-secondary">
                              <p>{m.department || "—"}</p>
                              {m.job_title && <p className="text-xs text-text-muted">{m.job_title}</p>}
                            </td>
                            <td className="py-3 pr-4">
                              <Select
                                value={m.role}
                                onChange={(e) => updateRole(m, e.target.value)}
                                className="max-w-[180px]"
                              >
                                {STAFF_ROLES.map((r) => (
                                  <option key={r} value={r}>
                                    {r.replace(/_/g, " ")}
                                  </option>
                                ))}
                              </Select>
                            </td>
                            <td className="py-3 pr-4">
                              <Badge tone={memberOverrides.length > 0 ? "info" : "neutral"}>
                                {memberOverrides.length} custom
                              </Badge>
                            </td>
                            <td className="py-3 pr-4">
                              <button type="button" onClick={() => toggleActive(m)} className="min-h-[44px]">
                                <Badge tone={m.is_active ? "success" : "danger"}>
                                  {m.is_active ? "Active" : "Inactive"}
                                </Badge>
                              </button>
                            </td>
                            <td className="py-3 text-right">
                              <Button
                                variant="secondary"
                                className="px-3.5 text-xs"
                                onClick={() => {
                                  setOverrideReason("");
                                  setOverrideTarget(m);
                                }}
                              >
                                <Sliders className="h-3.5 w-3.5" /> Permissions
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            )
          )}

          {/* TAB 2: ROLE MATRIX */}
          {activeTab === "roles" && (
            <Card>
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-text-primary">
                    Role Permission Matrix
                  </h2>
                  <p className="text-xs text-text-secondary">
                    Configure default permissions for each role. Super Admin always retains full access.
                  </p>
                </div>
                <Select
                  value={selectedRoleSlug}
                  onChange={(e) => setSelectedRoleSlug(e.target.value)}
                  className="sm:w-56"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r.replace(/_/g, " ")}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-6">
                {Object.entries(groupedCatalog).map(([moduleName, items]) => (
                  <div key={moduleName}>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-info">
                      {moduleName}
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {items.map((perm) => {
                        const roleObj = roleBySlug[selectedRoleSlug];
                        const permObj = permByCode[perm.code];
                        const enabled =
                          selectedRoleSlug === "super_admin" ||
                          (roleObj &&
                            permObj &&
                            rolePerms.some(
                              (rp) => rp.role_id === roleObj.id && rp.permission_id === permObj.id
                            ));
                        return (
                          <button
                            key={perm.code}
                            type="button"
                            disabled={selectedRoleSlug === "super_admin"}
                            onClick={() => toggleRolePermission(selectedRoleSlug, perm.code)}
                            className={`flex min-h-[52px] items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                              enabled
                                ? "border-accent/40 bg-accent-soft/40 text-text-primary"
                                : "border-border bg-bg-elevated text-text-secondary hover:border-border-strong"
                            } disabled:cursor-not-allowed disabled:opacity-75`}
                          >
                            <div className="pr-3">
                              <p className="text-sm font-semibold">{perm.label}</p>
                              <p className="text-xs text-text-muted">{perm.description}</p>
                            </div>
                            <Badge tone={enabled ? "success" : "neutral"}>
                              {enabled ? "Allowed" : "Denied"}
                            </Badge>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* TAB 3: TASKS */}
          {activeTab === "tasks" && (
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-text-primary">
                  Assigned Staff Tasks
                </h2>
                <span className="text-xs text-text-muted">{tasks.length} tasks</span>
              </div>
              {tasks.length === 0 ? (
                <p className="text-sm text-text-muted">No tasks assigned yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-xs uppercase text-text-muted">
                      <tr>
                        <th className="pb-3 pr-4">Task</th>
                        <th className="pb-3 pr-4">Assigned To</th>
                        <th className="pb-3 pr-4">Priority</th>
                        <th className="pb-3 pr-4">Due</th>
                        <th className="pb-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {tasks.map((t) => (
                        <tr key={t.id}>
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-text-primary">{t.title}</p>
                            {t.description && (
                              <p className="text-xs text-text-muted line-clamp-1">{t.description}</p>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-text-secondary">
                            {t.staff_members?.profiles?.full_name || t.staff_members?.profiles?.email || "Unassigned"}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge
                              tone={
                                t.priority === "urgent" || t.priority === "high"
                                  ? "danger"
                                  : t.priority === "medium"
                                  ? "warning"
                                  : "neutral"
                              }
                            >
                              {t.priority}
                            </Badge>
                          </td>
                          <td className="py-3 pr-4 text-xs text-text-secondary">
                            {t.due_date ? formatDate(t.due_date) : "—"}
                          </td>
                          <td className="py-3 text-right">
                            <Badge
                              tone={
                                t.status === "completed"
                                  ? "success"
                                  : t.status === "in_progress"
                                  ? "info"
                                  : "warning"
                              }
                            >
                              {t.status.replace(/_/g, " ")}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {/* TAB 4: PERFORMANCE & LOGS */}
          {activeTab === "performance" && (
            <div className="space-y-6">
              <Card>
                <h2 className="mb-4 font-display text-base font-bold text-text-primary">
                  30-Day Staff Performance Summary
                </h2>
                {perfSummary.length === 0 ? (
                  <p className="text-sm text-text-muted">
                    Performance metrics will appear after running the Phase 3 SQL migration and staff activity.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-border text-xs uppercase text-text-muted">
                        <tr>
                          <th className="pb-3 pr-4">Staff</th>
                          <th className="pb-3 pr-4">Role</th>
                          <th className="pb-3 pr-4">Orders Updated</th>
                          <th className="pb-3 pr-4">Shipments</th>
                          <th className="pb-3 pr-4">Tasks Done</th>
                          <th className="pb-3 pr-4">Tickets Resolved</th>
                          <th className="pb-3 text-right">Total Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {perfSummary.map((row) => (
                          <tr key={row.staff_member_id}>
                            <td className="py-3 pr-4">
                              <p className="font-semibold text-text-primary">{row.full_name}</p>
                              <p className="text-xs text-text-muted">{row.email}</p>
                            </td>
                            <td className="py-3 pr-4 capitalize text-text-secondary">
                              {row.role?.replace(/_/g, " ")}
                            </td>
                            <td className="py-3 pr-4 font-semibold">{row.orders_updated}</td>
                            <td className="py-3 pr-4 font-semibold text-info">{row.shipments_dispatched}</td>
                            <td className="py-3 pr-4 font-semibold text-success">{row.tasks_completed}</td>
                            <td className="py-3 pr-4 font-semibold">{row.tickets_resolved}</td>
                            <td className="py-3 text-right font-bold text-text-primary">{row.total_actions}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>

              <Card>
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="font-display text-base font-bold text-text-primary">
                    Staff Activity Audit Trail
                  </h2>
                  <Select
                    value={logActorFilter}
                    onChange={(e) => setLogActorFilter(e.target.value)}
                    className="sm:w-64"
                  >
                    <option value="all">All Staff Members</option>
                    {staff.map((m) => (
                      <option key={m.id} value={m.profile_id}>
                        {m.profiles?.full_name || m.profiles?.email}
                      </option>
                    ))}
                  </Select>
                </div>
                {filteredLogs.length === 0 ? (
                  <p className="text-sm text-text-muted">No matching activity logs.</p>
                ) : (
                  <ul className="divide-y divide-border/60">
                    {filteredLogs.slice(0, 30).map((log) => (
                      <li key={log.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-medium text-text-primary">
                            <span className="font-mono text-xs text-info">{log.action}</span> ·{" "}
                            {log.entity_type} {log.entity_id ? `#${log.entity_id.slice(0, 8)}` : ""}
                          </p>
                          <p className="text-xs text-text-muted">
                            {log.actor_email || "System"} ({log.actor_role || "—"})
                          </p>
                        </div>
                        <span className="text-xs text-text-muted">{formatDate(log.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}
        </>
      )}

      {/* MODAL: Create or Assign Staff */}
      <Modal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Add Staff Member"
      >
        <div className="mb-4 flex gap-2 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => {
              setStaffFormMsg("");
              setStaffModalMode("create");
            }}
            className={`min-h-[40px] flex-1 rounded-full px-4 text-xs font-semibold transition-colors ${
              staffModalMode === "create"
                ? "bg-accent text-white"
                : "border border-border bg-bg-elevated text-text-secondary"
            }`}
          >
            Create New Staff Account
          </button>
          <button
            type="button"
            onClick={() => {
              setStaffFormMsg("");
              setStaffModalMode("existing");
            }}
            className={`min-h-[40px] flex-1 rounded-full px-4 text-xs font-semibold transition-colors ${
              staffModalMode === "existing"
                ? "bg-accent text-white"
                : "border border-border bg-bg-elevated text-text-secondary"
            }`}
          >
            Assign Existing User
          </button>
        </div>

        {staffFormMsg && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
          >
            {staffFormMsg}
          </div>
        )}

        <form onSubmit={assignStaff} className="space-y-4">
          {staffModalMode === "create" ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  id="st-fullname"
                  label="Full Name"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Rohan Sharma"
                />
                <Input
                  id="st-phone"
                  label="Phone (optional)"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  id="st-email"
                  label="Staff Email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="rohan@mobiledesk.in"
                />
                <Input
                  id="st-password"
                  label="Initial Password (min 8 chars)"
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                />
              </div>
            </>
          ) : (
            <Select
              id="st-profile"
              label="Existing User Profile"
              required
              value={form.profile_id}
              onChange={(e) => setForm({ ...form, profile_id: e.target.value })}
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name || p.email} ({p.email})
                </option>
              ))}
            </Select>
          )}

          <Select
            id="st-role"
            label="Role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>
                {r.replace(/_/g, " ")}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="st-dept"
              label="Department (optional)"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              placeholder="Operations / Fulfillment"
            />
            <Input
              id="st-title"
              label="Job Title (optional)"
              value={form.job_title}
              onChange={(e) => setForm({ ...form, job_title: e.target.value })}
              placeholder="Senior Dispatch Specialist"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setAssignModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : staffModalMode === "create"
                ? "Create Staff Account"
                : "Assign Role"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Individual Permission Overrides */}
      <Modal
        open={Boolean(overrideTarget)}
        onClose={() => setOverrideTarget(null)}
        title={`Permission Overrides — ${overrideTarget?.profiles?.full_name || overrideTarget?.profiles?.email || ""}`}
        maxWidth="max-w-3xl"
      >
        {overrideTarget && (
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-bg-elevated p-3 text-xs text-text-secondary">
              Role: <strong className="capitalize text-text-primary">{overrideTarget.role.replace(/_/g, " ")}</strong>.
              Overrides explicitly grant or revoke specific permissions for this staff member.
            </div>
            <Input
              id="override-reason"
              label="Audit Reason (optional, recorded in activity logs)"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="Temporary inventory audit access"
            />
            <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
              {Object.entries(groupedCatalog).map(([moduleName, items]) => (
                <div key={moduleName}>
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-info">
                    {moduleName}
                  </h4>
                  <div className="space-y-2">
                    {items.map((perm) => {
                      const permObj = permByCode[perm.code];
                      const roleObj = roleBySlug[overrideTarget.role];
                      const roleDefault =
                        overrideTarget.role === "super_admin" ||
                        (roleObj &&
                          permObj &&
                          rolePerms.some(
                            (rp) => rp.role_id === roleObj.id && rp.permission_id === permObj.id
                          ));
                      const override = permObj
                        ? userPerms.find(
                            (up) =>
                              up.staff_member_id === overrideTarget.id &&
                              up.permission_id === permObj.id
                          )
                        : null;

                      return (
                        <div
                          key={perm.code}
                          className="flex flex-col gap-2 rounded-xl border border-border bg-bg-elevated p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <p className="text-sm font-semibold text-text-primary">{perm.label}</p>
                            <p className="text-xs text-text-muted">
                              {perm.code} · Role default: {roleDefault ? "Allowed" : "Denied"}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setUserOverride(overrideTarget.id, perm.code, "default")}
                              className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 text-xs font-semibold ${
                                !override
                                  ? "bg-accent text-white"
                                  : "border border-border bg-surface text-text-secondary"
                              }`}
                            >
                              <RotateCcw className="h-3 w-3" /> Default
                            </button>
                            <button
                              type="button"
                              onClick={() => setUserOverride(overrideTarget.id, perm.code, "grant")}
                              className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 text-xs font-semibold ${
                                override?.granted === true
                                  ? "bg-success text-white"
                                  : "border border-border bg-surface text-text-secondary"
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" /> Grant
                            </button>
                            <button
                              type="button"
                              onClick={() => setUserOverride(overrideTarget.id, perm.code, "revoke")}
                              className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 text-xs font-semibold ${
                                override?.granted === false
                                  ? "bg-danger text-white"
                                  : "border border-border bg-surface text-text-secondary"
                              }`}
                            >
                              <XCircle className="h-3 w-3" /> Revoke
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL: Assign Task */}
      <Modal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="Assign Staff Task">
        <form onSubmit={createTask} className="space-y-4">
          <Input
            id="task-title"
            label="Task Title"
            required
            value={taskForm.title}
            onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
            placeholder="Pack priority orders before 5 PM"
          />
          <Textarea
            id="task-desc"
            label="Description"
            rows={3}
            value={taskForm.description}
            onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
            placeholder="Include order numbers or instructions..."
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              id="task-staff"
              label="Assign To"
              value={taskForm.assigned_to}
              onChange={(e) => setTaskForm({ ...taskForm, assigned_to: e.target.value })}
            >
              <option value="">Unassigned</option>
              {staff
                .filter((m) => m.is_active)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.profiles?.full_name || m.profiles?.email}
                  </option>
                ))}
            </Select>
            <Select
              id="task-prio"
              label="Priority"
              value={taskForm.priority}
              onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
            <Input
              id="task-due"
              label="Due Date"
              type="datetime-local"
              value={taskForm.due_date}
              onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setTaskModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Assigning..." : "Create Task"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
