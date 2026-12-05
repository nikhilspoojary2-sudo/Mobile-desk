import { supabase } from "./supabase";

/**
 * Records an immutable staff action in public.activity_logs.
 */
export async function logActivity({
  actorId,
  actorEmail,
  actorRole,
  action,
  entityType,
  entityId = null,
  details = {},
}) {
  try {
    await supabase.from("activity_logs").insert({
      actor_id: actorId ?? null,
      actor_email: actorEmail ?? null,
      actor_role: actorRole ?? null,
      action,
      entity_type: entityType,
      entity_id: entityId ? String(entityId) : null,
      details,
    });
  } catch (err) {
    console.error("Activity log error:", err);
  }
}
