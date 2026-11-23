export const blankNotes = () => ({
  paints: "",
  mixtures: "",
  text: "",
  images: [],
});
export function normalizeNotes(notes) {
  if (notes === undefined) return blankNotes();
  if (
    !notes ||
    typeof notes !== "object" ||
    ["paints", "mixtures", "text"].some(
      (key) => typeof notes[key] !== "string",
    ) ||
    !Array.isArray(notes.images) ||
    notes.images.some(
      (image) =>
        !image ||
        typeof image.id !== "string" ||
        typeof image.caption !== "string" ||
        typeof image.src !== "string" ||
        !/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(image.src),
    )
  ) {
    throw Error("Ficha de pintura inválida no backup.");
  }
  return { ...notes, images: notes.images.map((image) => ({ ...image })) };
}
