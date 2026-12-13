import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultSettings,
  validateSettings,
  contactChannels,
  productReference,
  orderMessage,
  phoneForWhatsApp,
} from "../src/domain/catalog.js";
import { validateData } from "../src/storage.js";
const product = {
  id: "a112b124-3344-4567-890a-ff1122334455",
  name: "Peça de teste",
  price: 270,
  kind: "product",
  availability: "order",
  variants: [],
  finish: "Pintada",
  dimensions: "20 cm",
  paintNotes: { text: "dado interno" },
};
const shop = {
  ...defaultSettings,
  whatsapp: "(12) 99999-0000",
  instagram: "@breluart",
};
test("uma vitrine antiga continua funcionando com o Instagram e sem WhatsApp", () => {
  const legacy = validateSettings({ instagram: "breluart" });
  assert.deepEqual(
    contactChannels(legacy).map((c) => c.href),
    ["https://ig.me/m/breluart"],
  );
  assert.equal(legacy.whatsapp, "");
  assert.deepEqual(contactChannels(validateSettings({ instagram: "" })), []);
});
test("canais usam telefone brasileiro com DDD, com ou sem o código do Brasil", () => {
  assert.equal(phoneForWhatsApp("+55 (12) 99999-0000"), "5512999990000");
  assert.equal(phoneForWhatsApp("55 99999-0000"), "5555999990000");
  assert.equal(phoneForWhatsApp("(12) 3333-0000"), "551233330000");
  for (const value of [
    "+1 234 234 5555",
    "9 1234-1234",
    "texto",
    "123",
    "/5512999990000?",
  ])
    assert.throws(() => phoneForWhatsApp(value));
});
test("mensagem leva a opção selecionada, o preço correto e o texto do cliente", () => {
  const settings = validateSettings(shop);
  const msg = orderMessage(
    product,
    { label: "15 cm · Crua", price: 99.9 },
    "Azul & lilás? #1 💜",
    settings,
  );
  assert.match(msg, /15 cm · Crua/);
  assert.match(msg, /99,90/);
  assert.match(msg, /BR-A112B124/);
  assert.doesNotMatch(msg, /dado interno|270|Pintada/);
  const [ig, wa] = contactChannels(settings, msg);
  assert.equal(ig.href, "https://ig.me/m/breluart");
  const url = new URL(wa.href);
  assert.equal(url.origin + url.pathname, "https://wa.me/5512999990000");
  assert.equal(url.searchParams.get("text"), msg);
});
test("prazo, disponibilidade, pronta entrega e portfólio recebem perguntas adequadas", () => {
  assert.match(orderMessage(product), /prazo de produção/);
  assert.match(
    orderMessage({ ...product, availability: "unavailable" }),
    /novamente/,
  );
  assert.match(
    orderMessage({ ...product, availability: "ready" }),
    /ainda está disponível/,
  );
  const custom = orderMessage({ ...product, kind: "portfolio" });
  assert.match(custom, /criação parecida/);
  assert.doesNotMatch(custom, /R\$/);
  assert.equal(productReference(product.id), "BR-A112B124");
  assert.notEqual(productReference("antigo-1"), productReference("antigo-2"));
});
test("backup mantém uma vitrine com WhatsApp apenas e texto próprio", () => {
  const settings = validateSettings({
    ...shop,
    instagram: "",
    messageIntro: "Oi, tudo bem?",
    messageEnding: "Vocês entregam em Taubaté?",
  });
  const restored = validateData(
    JSON.parse(JSON.stringify({ pieces: [], expenses: [], settings })),
  ).settings;
  assert.deepEqual(restored, settings);
  assert.deepEqual(
    contactChannels(restored).map((c) => c.id),
    ["whatsapp"],
  );
  const message = orderMessage(product, null, "", restored);
  assert.ok(message.startsWith(settings.messageIntro));
  assert.ok(message.endsWith(settings.messageEnding));
});
