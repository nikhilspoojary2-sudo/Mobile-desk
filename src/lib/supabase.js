import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? "";
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  "";

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  !supabaseUrl.includes("your-project-ref");

export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder-key"
);

/**
 * Ephemeral Supabase client (does not persist or overwrite the active Admin session)
 * used by Admins to register new staff accounts via Supabase Auth.
 */
export function createEphemeralAuthClient() {
  return createClient(
    supabaseUrl || "https://placeholder.supabase.co",
    supabaseAnonKey || "placeholder-key",
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );
}

/**
 * Uploads a file to a Supabase Storage bucket and returns its public URL.
 */
export async function uploadStorageFile(bucket, file, folder = "") {
  const ext = file.name.split(".").pop() || "png";
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filePath = folder ? `${folder}/${safeName}` : safeName;

  const { error } = await supabase.storage.from(bucket).upload(filePath, file, {
    cacheControl: "3600",
    upsert: false,
  });

  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}

/**
 * Deletes a file from a Supabase Storage bucket given its public URL.
 * Safely no-ops for external URLs (e.g. placeholder images).
 */
export async function deleteStorageFile(bucket, publicUrl) {
  if (!publicUrl) return;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return;

  const filePath = decodeURIComponent(publicUrl.slice(idx + marker.length).split("?")[0]);
  if (!filePath) return;

  const { error } = await supabase.storage.from(bucket).remove([filePath]);
  if (error) throw error;
}

/**
 * Extracts the real JSON error message from a Supabase Edge Function invocation error.
 */
export async function extractFunctionError(err, data, fallback = "Edge Function request failed.") {
  if (data?.error) return data.error;
  if (err?.context && typeof err.context.json === "function") {
    try {
      const body = await err.context.json();
      if (body?.error) return body.error;
      if (body?.message) return body.message;
    } catch {
      // ignore JSON parse errors
    }
  }
  return err?.message || fallback;
}
