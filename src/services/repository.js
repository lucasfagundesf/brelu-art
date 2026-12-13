import { supabase, demoMode } from "./client.js";
import { validateData } from "../storage.js";
import {
  toPublicProduct,
  defaultSettings,
  validateSettings,
} from "../domain/catalog.js";

async function unwrap(request) {
  const { data, error } = await request;
  if (error?.message?.includes("brelu_settings_fields"))
    throw Error(
      "Confira os canais e aplique o arquivo ativar-canais-brelu.sql no Supabase se estiver atualizando a V2.",
    );
  if (error) throw Error(error.message);
  return data;
}
// Evita truncar backups quando o ateliê ultrapassar o limite padrão da API.
async function allRows(table) {
  const rows = [];
  for (let start = 0; ; start += 500) {
    const page = await unwrap(
      supabase
        .from(table)
        .select("data")
        .order("id")
        .range(start, start + 499),
    );
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}
async function demoRead() {
  const { demoKey, createDemoData } = await import("./demo.js");
  const saved = localStorage.getItem(demoKey);
  if (saved) return validateData(JSON.parse(saved));
  const data = await createDemoData();
  localStorage.setItem(demoKey, JSON.stringify(data));
  return data;
}
async function demoWrite(data) {
  const { demoKey } = await import("./demo.js");
  localStorage.setItem(demoKey, JSON.stringify(validateData(data)));
}
export async function loadPublic() {
  if (demoMode) {
    const d = await demoRead();
    return {
      products: d.pieces.map(toPublicProduct).filter(Boolean),
      settings: d.settings || defaultSettings,
    };
  }
  if (!supabase) return { products: [], settings: defaultSettings };
  const [rows, settings] = await Promise.all([
    allRows("brelu_catalog"),
    unwrap(
      supabase.from("brelu_settings").select("data").eq("id", 1).maybeSingle(),
    ),
  ]);
  return {
    products: rows.map((row) => row.data),
    settings: validateSettings(settings?.data || defaultSettings),
  };
}
export async function loadPrivate() {
  if (demoMode) return demoRead();
  const allowed = await unwrap(supabase.rpc("brelu_is_admin"));
  if (!allowed)
    throw Error("Esta conta não tem acesso administrativo à Brelu.");
  const [pieces, expenses, settings] = await Promise.all([
    allRows("brelu_pieces"),
    allRows("brelu_expenses"),
    unwrap(
      supabase.from("brelu_settings").select("data").eq("id", 1).maybeSingle(),
    ),
  ]);
  return validateData({
    pieces: pieces
      .map((r) => r.data)
      .sort((a, b) => (b.updated || "").localeCompare(a.updated || "")),
    expenses: expenses.map((r) => r.data),
    settings: settings?.data || defaultSettings,
  });
}
export async function savePiece(piece) {
  if (demoMode) {
    const d = await demoRead();
    await demoWrite({
      ...d,
      pieces: [piece, ...d.pieces.filter((p) => p.id !== piece.id)],
    });
    return;
  }
  await unwrap(
    supabase
      .from("brelu_pieces")
      .upsert({
        id: piece.id,
        data: piece,
        updated_at: new Date().toISOString(),
      })
      .select("id")
      .single(),
  );
}
export async function deletePiece(id) {
  if (demoMode) {
    const d = await demoRead();
    await demoWrite({ ...d, pieces: d.pieces.filter((p) => p.id !== id) });
    return;
  }
  await unwrap(
    supabase.from("brelu_pieces").delete().eq("id", id).select("id").single(),
  );
}
export async function saveExpense(item) {
  if (demoMode) {
    const d = await demoRead();
    await demoWrite({ ...d, expenses: [item, ...d.expenses] });
    return;
  }
  await unwrap(
    supabase
      .from("brelu_expenses")
      .insert({ id: item.id, data: item })
      .select("id")
      .single(),
  );
}
export async function deleteExpense(id) {
  if (demoMode) {
    const d = await demoRead();
    await demoWrite({ ...d, expenses: d.expenses.filter((e) => e.id !== id) });
    return;
  }
  await unwrap(
    supabase.from("brelu_expenses").delete().eq("id", id).select("id").single(),
  );
}
export async function saveSettings(settings) {
  const safe = validateSettings(settings);
  if (demoMode) {
    const d = await demoRead();
    await demoWrite({ ...d, settings: safe });
    return;
  }
  await unwrap(
    supabase
      .from("brelu_settings")
      .upsert({ id: 1, data: safe })
      .select("id")
      .single(),
  );
}
export async function importData(raw) {
  const data = validateData(raw);
  if (demoMode) {
    await demoWrite(data);
    return;
  }
  await unwrap(
    supabase.rpc("brelu_import_backup", {
      payload: { ...data, format: "atelie-v1", schemaVersion: 3 },
    }),
  );
}
