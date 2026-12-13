import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), "VITE_"), ...process.env };
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (key) {
    let allowed = key.startsWith("sb_publishable_");
    if (!allowed) {
      try {
        allowed =
          JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString())
            .role === "anon";
      } catch {}
    }
    if (!allowed)
      throw Error(
        "Use apenas a chave publicável ou anon do Supabase. Chaves secretas não podem entrar no build.",
      );
  }
  return { base: "./" };
});
