import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
// Não permita que uma chave de servidor seja embutida acidentalmente no front-end.
function isPublicKey(value) {
  if (!value) return false;
  if (value.startsWith("sb_publishable_")) return true;
  try {
    return (
      JSON.parse(
        atob(value.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
      ).role === "anon"
    );
  } catch {
    return false;
  }
}
export const configured = Boolean(
  url && /^https:\/\//.test(url) && isPublicKey(key),
);
// A demonstração só existe no modo explícito "demo". Nunca habilita acesso ao Supabase.
export const demoMode = import.meta.env.MODE === "demo";
export const supabase = configured && !demoMode ? createClient(url, key) : null;
