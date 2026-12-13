import { blankNotes, normalizeNotes } from "./paintNotes.js";
import { defaults } from "./fields.js";
import { calculate, normalize } from "./pricing.js";
import {
  blankCommerce,
  normalizeCommerce,
  validatePublication,
  validateSettings,
  safeImage,
} from "./domain/catalog.js";
export const dataKey = "atelie-v1",
  draftKey = "brelu-draft-v1";
export const emptyDraft = () => ({
  values: {
    name: "",
    category: "Imagem religiosa",
    version: "Crua",
    channel: "Venda direta",
    ...defaults,
  },
  photo: "",
  paintNotes: blankNotes(),
  commerce: blankCommerce(),
  session: crypto.randomUUID(),
  editing: null,
});
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function validateData(data) {
  if (!Array.isArray(data?.pieces) || !Array.isArray(data.expenses))
    throw Error("Formato de backup inválido.");
  for (const item of data.pieces) {
    if (
      typeof item.id !== "string" ||
      typeof item.values?.name !== "string" ||
      typeof item.photo !== "string" ||
      (item.photo && !safeImage(item.photo))
    )
      throw Error("Peça inválida no backup.");
    calculate(item.values);
    normalizeNotes(item.paintNotes);
    validatePublication(item);
  }
  for (const e of data.expenses)
    if (
      typeof e.id !== "string" ||
      typeof e.description !== "string" ||
      typeof e.kind !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(e.date) ||
      !Number.isFinite(e.amount) ||
      e.amount <= 0
    )
      throw Error("Gasto inválido no backup.");
  if (
    new Set(data.pieces.map((p) => p.id)).size !== data.pieces.length ||
    new Set(data.expenses.map((e) => e.id)).size !== data.expenses.length
  )
    throw Error("O backup contém IDs repetidos.");
  return {
    pieces: data.pieces.map((p) => ({
      ...p,
      values: normalize(p.values),
      paintNotes: normalizeNotes(p.paintNotes),
      commerce: normalizeCommerce(p.commerce),
    })),
    expenses: data.expenses,
    ...(data.settings ? { settings: validateSettings(data.settings) } : {}),
  };
}
export function today() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function downloadBackup(data, beforeImport = false) {
  const blob = new Blob(
    [
      JSON.stringify(
        { ...data, format: "atelie-v1", schemaVersion: 3 },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = beforeImport
    ? "brelu-antes-da-importacao-" +
      new Date().toISOString().replace(/[:.]/g, "-") +
      ".json"
    : "brelu-art-backup-" + today() + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export async function resizePhoto(file, maxSide = 1200) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw Error("Escolha uma imagem JPG, PNG ou WebP de até 10 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height)),
      canvas = document.createElement("canvas");
    canvas.width = bitmap.width * scale;
    canvas.height = bitmap.height * scale;
    canvas
      .getContext("2d")
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.75);
  } finally {
    bitmap.close();
  }
}
