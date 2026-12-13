import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "../src/fields.js";
import { blankNotes } from "../src/paintNotes.js";
import {
  blankCommerce,
  toPublicProduct,
  validatePublication,
  orderMessage,
  normalizeCommerce,
} from "../src/domain/catalog.js";
import { validateData } from "../src/storage.js";
const piece = () => ({
  id: "p1",
  values: {
    ...defaults,
    name: "Peça de teste",
    category: "Figure",
    version: "Pintada",
  },
  photo: "data:image/png;base64,aGVsbG8=",
  paintNotes: { ...blankNotes(), text: "Receita privada" },
  commerce: {
    ...blankCommerce(),
    published: true,
    description: "Peça pintada.",
    price: 180,
    dimensions: "21 cm",
    leadTime: "15 dias úteis",
  },
});
test("projeção pública exclui custos, notas e campos extras aninhados", () => {
  const p = piece();
  p.secret = "privado";
  p.commerce.secret = "interno";
  p.commerce.variants = [{ id: "v", label: "Pintada", price: 180, cost: 50 }];
  const pub = toPublicProduct(p);
  assert.equal(pub.price, 180);
  assert.equal(pub.name, p.values.name);
  for (const key of ["values", "paintNotes", "secret", "commerce"])
    assert.equal(key in pub, false);
  assert.deepEqual(pub.variants, [{ id: "v", label: "Pintada", price: 180 }]);
});
test("preço aprovado não muda quando o custo aumenta", () => {
  const p = piece();
  p.values.rollPrice = 900;
  assert.equal(toPublicProduct(p).price, 180);
});
test("rascunhos não aparecem e publicação incompleta falha", () => {
  const p = piece();
  p.commerce.published = false;
  assert.equal(toPublicProduct(p), null);
  p.commerce.published = true;
  p.photo = "";
  assert.throws(() => validatePublication(p), /foto/);
  p.photo = "data:image/png;base64,aGVsbG8=";
  p.commerce.price = "";
  assert.throws(() => validatePublication(p), /preço/);
  p.commerce.price = 100;
  p.commerce.leadTime = "";
  assert.throws(() => validatePublication(p), /prazo/);
});
test("backup legado permanece privado e conserva a ficha de pintura", () => {
  const p = piece();
  delete p.commerce;
  const result = validateData({ pieces: [p], expenses: [] });
  assert.equal(result.pieces[0].commerce.published, false);
  assert.deepEqual(result.pieces[0].paintNotes, p.paintNotes);
});
test("backup v3 mantém preços aprovados, fotos, configurações e variantes", () => {
  const d = { pieces: [piece()], expenses: [] };
  assert.deepEqual(validateData(JSON.parse(JSON.stringify(d))), d);
  assert.throws(
    () => validateData({ pieces: [piece(), piece()], expenses: [] }),
    /IDs/,
  );
});
test("links de script e opções inválidas são rejeitados", () => {
  assert.throws(() =>
    normalizeCommerce({ ...blankCommerce(), videoUrl: "javascript:alert(1)" }),
  );
  assert.throws(() =>
    normalizeCommerce({
      ...blankCommerce(),
      gallery: [{ id: "x", alt: "", src: "data:image/svg+xml,<svg/>" }],
    }),
  );
  assert.throws(() =>
    normalizeCommerce({
      ...blankCommerce(),
      variants: [{ id: "x", label: "", price: 20 }],
    }),
  );
});
test("mensagem usa o preço e o acabamento selecionados", () => {
  const message = orderMessage(toPublicProduct(piece()), {
    label: "15 cm · Crua",
    price: 90,
  });
  assert.match(message, /15 cm · Crua/);
  assert.match(message, /90,00/);
  assert.doesNotMatch(message, /Receita privada/);
});
