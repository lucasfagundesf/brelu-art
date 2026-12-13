import { defaults } from "../fields.js";
import { blankNotes } from "../paintNotes.js";
import { blankCommerce, defaultSettings } from "../domain/catalog.js";

export const demoKey = "brelu-demo-v2";
export async function createDemoData() {
  const response = await fetch(
    import.meta.env.BASE_URL + "demo/ghost-trio.png",
  );
  if (!response.ok)
    throw Error("Não foi possível carregar a imagem de demonstração.");
  const blob = await response.blob();
  const photo = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  return {
    settings: defaultSettings,
    expenses: [],
    pieces: [
      {
        id: "exemplo-ghost-trio",
        photo,
        updated: new Date().toISOString(),
        values: {
          ...defaults,
          name: "Ghost Trio",
          category: "Figure",
          version: "Pintada",
          grams: 280,
          paintHours: 4,
        },
        paintNotes: {
          ...blankNotes(),
          text: "Ficha de exemplo. Substitua pelas suas anotações.",
        },
        commerce: {
          ...blankCommerce(),
          published: true,
          featured: true,
          price: 320,
          description:
            "Exemplo de cadastro para conhecer a vitrine. A imagem é uma referência do projeto; preços, medidas e prazos são ilustrativos.",
          dimensions: "21 cm de altura",
          leadTime: "15 a 20 dias úteis",
          variants: [
            { id: "pintada", label: "21 cm · Pintada", price: 320 },
            { id: "crua", label: "21 cm · Sem pintura", price: 180 },
          ],
        },
      },
    ],
  };
}
