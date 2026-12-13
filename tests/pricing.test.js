import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "../src/fields.js";
import { calculate } from "../src/pricing.js";
import { validateData } from "../src/storage.js";
import { blankCommerce } from "../src/domain/catalog.js";
test("pintura e taxas por peça em lote", () => {
  const r = calculate({
    ...defaults,
    quantity: 3,
    paintHours: 1,
    paintMinutes: 30,
    paintRate: 4,
    hourRate: 20,
    fee: 15,
    fixed: 4,
  });
  assert.equal(r.parts["Tintas (estimativa)"], 6);
  assert.equal(r.parts["Mão de obra da pintura"], 30);
  assert.ok(Math.abs(r.price - r.cost - r.fees - r.profit) < 1e-9);
  assert.throws(() => calculate({ ...defaults, fee: 70, margin: 30 }));
});
test("backup de peça anterior à seção de pintura mantém o custo", () => {
  const old = { ...defaults, prep: 10, labor: 5 };
  delete old.paintHours;
  delete old.paintMinutes;
  delete old.paintRate;
  const data = validateData({
    pieces: [{ id: "test", values: { name: "Teste", ...old }, photo: "" }],
    expenses: [],
  });
  assert.equal(calculate(data.pieces[0].values).price.toFixed(2), "29.74");
});

test("backup antigo recebe ficha vazia e conserva todos os dados", () => {
  const piece = {
    id: "legacy",
    photo: "",
    values: { name: "Boiadeiro", ...defaults },
  };
  const expense = {
    id: "expense",
    description: "Tintas",
    kind: "Pintura",
    date: "2026-11-23",
    amount: 40,
  };
  const result = validateData({
    format: "atelie-v1",
    pieces: [piece],
    expenses: [expense],
  });
  assert.deepEqual(result.pieces[0].paintNotes, {
    paints: "",
    mixtures: "",
    text: "",
    images: [],
  });
  assert.deepEqual(result.pieces[0].values, piece.values);
  assert.deepEqual(result.expenses, [expense]);
});

test("exportação e reimportação preservam notas, imagens e legendas", () => {
  const paintNotes = {
    paints: "Acrilex magenta",
    mixtures: "2 magenta + 1 ultramar",
    text: "Duas camadas\nVerniz fosco",
    images: [
      {
        id: "ref",
        caption: "Cor final",
        src: "data:image/png;base64,aGVsbG8=",
      },
    ],
  };
  const data = {
    pieces: [
      {
        id: "new",
        photo: "",
        values: { name: "Gengar", ...defaults },
        paintNotes,
      },
    ],
    expenses: [],
  };
  const backup = JSON.parse(
    JSON.stringify({ format: "atelie-v1", schemaVersion: 2, ...data }),
  );
  assert.deepEqual(validateData(backup), {
    ...data,
    pieces: data.pieces.map((p) => ({ ...p, commerce: blankCommerce() })),
  });
  assert.throws(() =>
    validateData({
      ...data,
      pieces: [
        {
          ...data.pieces[0],
          paintNotes: {
            ...paintNotes,
            images: [{ id: "bad", caption: "", src: "javascript:alert(1)" }],
          },
        },
      ],
    }),
  );
});
