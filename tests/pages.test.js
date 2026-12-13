import test from "node:test";
import assert from "node:assert/strict";
import { pagesConfig } from "../scripts/build-pages.mjs";
const url = "https://exemplo-de-teste.supabase.co";
const key = "sb_publishable_exemploDeTeste1234";
const config = { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key };
test("Pages aceita a URL e a chave com ou sem o nome da variável", () => {
  assert.deepEqual(pagesConfig(config), config);
  assert.deepEqual(
    pagesConfig({
      VITE_SUPABASE_URL: ' VITE_SUPABASE_URL = "' + url + '/" ',
      VITE_SUPABASE_PUBLISHABLE_KEY: "VITE_SUPABASE_PUBLISHABLE_KEY=" + key,
    }),
    config,
  );
  assert.deepEqual(
    pagesConfig({
      ...config,
      VITE_SUPABASE_URL: "exemplo-de-teste.supabase.co",
    }),
    config,
  );
});
test("Pages recusa URLs e chaves privadas sem imprimir os valores", () => {
  for (const wrong of [
    { VITE_SUPABASE_URL: "https://supabase.co.example.net" },
    { VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_nao_publicar" },
    { VITE_SUPABASE_URL: "postgresql://senha@localhost" },
  ]) {
    assert.throws(
      () => pagesConfig({ ...config, ...wrong }),
      (e) => !e.message.includes(Object.values(wrong)[0]),
    );
  }
});
