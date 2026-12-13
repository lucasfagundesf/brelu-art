// Lê as duas entradas do GitHub Actions sem imprimir os valores no log.
import { parseEnv } from "node:util";
import { build } from "vite";
import { pathToFileURL } from "node:url";

function read(input, name) {
  const value = (input[name] || "").trim().replace(/^\uFEFF/, "");
  if (!value) throw Error("Falta " + name + " no GitHub Actions.");
  // Aceita o valor isolado ou a linha NOME=valor copiada do .env.local.
  const unquoted = value.replace(/^(["'`])([\s\S]*)\1$/, "$2").trim();
  const raw = unquoted.replace(/^export\s+/, "");
  const settings = parseEnv(raw);
  if (Object.hasOwn(settings, name)) return settings[name].trim();
  return raw.replace(new RegExp("^" + name + "\\s*:\\s*", "i"), "").trim();
}

export function pagesConfig(input) {
  const urlName = "VITE_SUPABASE_URL";
  const keyName = "VITE_SUPABASE_PUBLISHABLE_KEY";
  const url = read(input, urlName);
  const key = read(input, keyName);
  const match = url.match(/^(?:https:\/\/)?([a-z0-9-]+)\.supabase\.co\/?$/i);
  if (!match || /^(seu-projeto|x+)$/i.test(match[1])) {
    if (/^(sb_|eyJ)/.test(url))
      throw Error(
        "VITE_SUPABASE_URL recebeu uma chave. Confira os dois campos no GitHub.",
      );
    throw Error(
      "VITE_SUPABASE_URL inválida. Copie a Project URL do Supabase em https://<projeto>.supabase.co.",
    );
  }
  let valid =
    /^sb_publishable_[a-zA-Z0-9_-]{12,}$/.test(key) &&
    !/SUA_CHAVE_PUBLICA/.test(key);
  if (key.startsWith("eyJ") && key.split(".").length === 3) {
    try {
      const data = JSON.parse(
        Buffer.from(key.split(".")[1], "base64url").toString(),
      );
      valid = data.role === "anon" && (!data.ref || data.ref === match[1]);
    } catch {
      valid = false;
    }
  }
  if (!valid)
    throw Error(
      "Confira VITE_SUPABASE_PUBLISHABLE_KEY. Use apenas a chave publicável do mesmo projeto.",
    );
  return {
    [urlName]: "https://" + match[1].toLowerCase() + ".supabase.co",
    [keyName]: key,
  };
}

async function checkStore(config) {
  // Confere a leitura pública da vitrine antes de substituir o site atual.
  for (const table of ["brelu_settings", "brelu_catalog"]) {
    const endpoint =
      config.VITE_SUPABASE_URL + "/rest/v1/" + table + "?select=id&limit=1";
    const response = await fetch(endpoint, {
      headers: { apikey: config.VITE_SUPABASE_PUBLISHABLE_KEY },
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    }).catch(() => null);
    if (!response)
      throw Error(
        "O Supabase não respondeu. Confira a URL do projeto e se está ativo.",
      );
    if (!response.ok)
      throw Error(
        "Falha ao ler " +
          table +
          " (HTTP " +
          response.status +
          "). Confira o projeto e a chave publicável.",
      );
    if (!Array.isArray(await response.json().catch(() => null)))
      throw Error("Resposta inesperada da vitrine.");
  }
  console.log("Leitura pública das configurações e do catálogo confirmada.");
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const config = pagesConfig(process.env);
    await checkStore(config);
    Object.assign(process.env, config);
    await build();
  } catch (error) {
    console.error("::error::" + error.message);
    process.exitCode = 1;
  }
}
