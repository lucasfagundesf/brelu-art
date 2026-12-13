// PostgreSQL real em WebAssembly. Simula os papéis e o auth.uid() fornecidos pelo Supabase.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { defaults } from "../src/fields.js";
import {
  blankCommerce,
  defaultSettings,
  toPublicProduct,
} from "../src/domain/catalog.js";
const admin = "00000000-0000-0000-0000-000000000001";
const stranger = "00000000-0000-0000-0000-000000000002";
const piece = {
  id: "p1",
  values: {
    ...defaults,
    name: "Peça protegida",
    category: "Figure",
    version: "Pintada",
  },
  photo: "data:image/png;base64,aGVsbG8=",
  paintNotes: {
    paints: "Segredo",
    mixtures: "Receita secreta",
    text: "Privado",
    images: [],
  },
  commerce: {
    ...blankCommerce(),
    published: true,
    description: "Descrição comercial.",
    price: 180,
    dimensions: "21 cm",
    leadTime: "15 dias úteis",
  },
};
test("banco: isolamento, publicação e restauração atômica", async (t) => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth,public to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;
      insert into auth.users values('${admin}'),('${stranger}');`);
    const schema = await readFile(
      new URL("../supabase/schema.sql", import.meta.url),
      "utf8",
    );
    await db.exec(schema);
    await db.exec(schema); // A instalação pode ser repetida sem apagar dados.
    // O PGlite não tem a extensão safeupdate do Supabase.
    const patch = await readFile(
      new URL("../supabase/corrigir-importacao-brelu.sql", import.meta.url),
      "utf8",
    );
    const fn = schema
      .slice(
        schema.indexOf("create or replace function public.brelu_import_backup"),
      )
      .split("$$;")[0];
    assert.ok(patch.includes(fn + "$$;"));
    for (const table of ["brelu_pieces", "brelu_expenses"]) {
      const statement = fn
        .split("delete from public." + table)[1]
        ?.split(";")[0];
      assert.match(statement, /where\s+not\s+exists/i);
    }
    await db.query("insert into brelu_admins values ($1)", [admin]);
    async function as(role, id, fn) {
      return db.transaction(async (tx) => {
        await tx.exec("set local role " + role);
        await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [
          id || "",
        ]);
        return fn(tx);
      });
    }
    await t.test(
      "administrador publica e a projeção corresponde aos campos públicos",
      async () => {
        await as("authenticated", admin, (tx) =>
          tx.query("insert into brelu_pieces(id,data) values($1,$2)", [
            piece.id,
            JSON.stringify(piece),
          ]),
        );
        const rows = await as("anon", null, (tx) =>
          tx.query("select data from brelu_catalog"),
        );
        assert.deepEqual(rows.rows[0].data, toPublicProduct(piece));
        assert.doesNotMatch(
          JSON.stringify(rows.rows),
          /Receita secreta|rollPrice|paintNotes/,
        );
      },
    );
    await t.test(
      "visitante não lê custos e não altera a vitrine nem configurações",
      async () => {
        await assert.rejects(
          as("anon", null, (tx) => tx.query("select * from brelu_pieces")),
          /permission denied/,
        );
        await assert.rejects(
          as("anon", null, (tx) => tx.query("select * from brelu_expenses")),
          /permission denied/,
        );
        await assert.rejects(
          as("anon", null, (tx) => tx.query("delete from brelu_catalog")),
          /permission denied/,
        );
        await assert.rejects(
          as("anon", null, (tx) => tx.query("delete from brelu_admins")),
          /permission denied/,
        );
      },
    );
    await t.test(
      "usuário autenticado sem autorização não acessa o painel",
      async () => {
        const r = await as("authenticated", stranger, (tx) =>
          tx.query("select * from brelu_pieces"),
        );
        assert.equal(r.rows.length, 0);
        await assert.rejects(
          as("authenticated", stranger, (tx) =>
            tx.query("insert into brelu_pieces(id,data) values($1,$2)", [
              "other",
              JSON.stringify({ ...piece, id: "other" }),
            ]),
          ),
          /row-level security/,
        );
        const r2 = await as("authenticated", stranger, (tx) =>
          tx.query(
            "update brelu_settings set data=jsonb_set(data,'{instagram}','\"invasor\"') returning id",
          ),
        );
        assert.equal(r2.rows.length, 0);
        await assert.rejects(
          as("authenticated", stranger, (tx) =>
            tx.query("insert into brelu_admins values($1)", [stranger]),
          ),
          /permission denied/,
        );
        await assert.rejects(
          as("authenticated", stranger, (tx) =>
            tx.query("select brelu_import_backup($1)", [
              JSON.stringify({ format: "atelie-v1", pieces: [], expenses: [] }),
            ]),
          ),
          /Acesso negado/,
        );
      },
    );
    await t.test(
      "custos alterados não mudam o preço publicado e campos desconhecidos não vazam",
      async () => {
        const changed = {
          ...piece,
          values: { ...piece.values, rollPrice: 900 },
          commerce: {
            ...piece.commerce,
            secret: "Segredo adicional",
            variants: [{ id: "v", label: "Crua", price: 100, cost: 35 }],
          },
        };
        await as("authenticated", admin, (tx) =>
          tx.query("update brelu_pieces set data=$1 where id=$2", [
            JSON.stringify(changed),
            piece.id,
          ]),
        );
        const r = await as("anon", null, (tx) =>
          tx.query("select data from brelu_catalog"),
        );
        assert.equal(r.rows[0].data.price, 180);
        assert.deepEqual(r.rows[0].data.variants, [
          { id: "v", label: "Crua", price: 100 },
        ]);
        assert.doesNotMatch(JSON.stringify(r.rows), /secret|cost|rollPrice/);
      },
    );
    await t.test(
      "importação inválida faz rollback até da vitrine",
      async () => {
        const before = await db.query("select data from brelu_pieces");
        const pubBefore = await db.query("select data from brelu_catalog");
        const bad = {
          ...piece,
          id: "bad",
          commerce: { ...piece.commerce, price: 0 },
        };
        await assert.rejects(
          as("authenticated", admin, (tx) =>
            tx.query("select brelu_import_backup($1)", [
              JSON.stringify({
                format: "atelie-v1",
                pieces: [bad],
                expenses: [],
              }),
            ]),
          ),
          /preço/,
        );
        assert.deepEqual(
          (await db.query("select data from brelu_pieces")).rows,
          before.rows,
        );
        assert.deepEqual(
          (await db.query("select data from brelu_catalog")).rows,
          pubBefore.rows,
        );
      },
    );
    await t.test("despublicar preserva as notas internas", async () => {
      await as("authenticated", admin, (tx) =>
        tx.query(
          "update brelu_pieces set data=jsonb_set(data,'{commerce,published}','false') where id=$1",
          [piece.id],
        ),
      );
      assert.equal(
        (
          await as("anon", null, (tx) =>
            tx.query("select * from brelu_catalog"),
          )
        ).rows.length,
        0,
      );
      assert.equal(
        (
          await as("authenticated", admin, (tx) =>
            tx.query("select data from brelu_pieces"),
          )
        ).rows[0].data.paintNotes.text,
        "Privado",
      );
    });
    await t.test(
      "restauração substitui registros e publicação de forma consistente",
      async () => {
        const imported = { ...piece, id: "restored" };
        const payload = {
          format: "atelie-v1",
          schemaVersion: 3,
          pieces: [imported],
          expenses: [
            {
              id: "e1",
              description: "Tintas",
              kind: "Pintura",
              amount: 40,
              date: "2026-12-10",
            },
          ],
        };
        await as("authenticated", admin, (tx) =>
          tx.query("select brelu_import_backup($1)", [JSON.stringify(payload)]),
        );
        assert.equal(
          (await db.query("select id from brelu_pieces")).rows[0].id,
          "restored",
        );
        assert.equal(
          (
            await as("anon", null, (tx) =>
              tx.query("select id from brelu_catalog"),
            )
          ).rows[0].id,
          "restored",
        );
        await as("authenticated", admin, (tx) =>
          tx.query("delete from brelu_pieces where id=$1", ["restored"]),
        );
        assert.equal(
          (await db.query("select * from brelu_catalog")).rows.length,
          0,
        );
      },
    );
    await t.test(
      "corrigir a função preserva dados e a importação aceita 19 rascunhos sem gastos",
      async () => {
        await as("authenticated", admin, (tx) =>
          tx.query("insert into brelu_pieces(id,data) values($1,$2)", [
            piece.id,
            JSON.stringify(piece),
          ]),
        );
        const snapshot = async () =>
          (
            await db.query(`select
        (select jsonb_agg(p) from brelu_pieces p) as pieces,
        (select jsonb_agg(e) from brelu_expenses e) as expenses,
        (select jsonb_agg(c) from brelu_catalog c) as catalog,
        (select jsonb_agg(s) from brelu_settings s) as settings`)
          ).rows;
        const before = await snapshot();
        await db.exec(patch);
        await db.exec(patch);
        assert.deepEqual(await snapshot(), before);
        const payload = {
          format: "atelie-v1",
          schemaVersion: 3,
          settings: defaultSettings,
          pieces: Array.from({ length: 19 }, (_, i) => ({
            ...piece,
            id: "p" + (i + 1),
            commerce: blankCommerce(),
            values: { ...piece.values, name: "Rascunho " + (i + 1) },
          })),
          expenses: [],
        };
        const restore = (backup) =>
          as("authenticated", admin, (tx) =>
            tx.query("select brelu_import_backup($1)", [
              JSON.stringify(backup),
            ]),
          );
        await assert.rejects(
          restore({ ...payload, settings: { instagram: "inválido!" } }),
        );
        assert.deepEqual(await snapshot(), before);
        await restore(payload);
        await restore(payload);
        const [after] = await snapshot();
        assert.equal(after.pieces.length, 19);
        assert.equal(
          after.pieces.find((p) => p.id === "p1").data.values.name,
          "Rascunho 1",
        );
        assert.equal(after.expenses, null);
        assert.equal(after.catalog, null);
        assert.deepEqual(after.settings[0].data, defaultSettings);
      },
    );
    await t.test(
      "a atualização dos canais preserva as peças e permite editar somente os campos da vitrine",
      async () => {
        const migration = await readFile(
          new URL("../supabase/ativar-canais-brelu.sql", import.meta.url),
          "utf8",
        );
        const before = await db.query(
          "select data from brelu_pieces order by id",
        );
        const current = await db.query(
          "select data from brelu_settings where id=1",
        );
        await db.exec(migration);
        await db.exec(migration);
        assert.deepEqual(
          (await db.query("select data from brelu_settings where id=1")).rows,
          current.rows,
        );
        assert.deepEqual(
          (await db.query("select data from brelu_pieces order by id")).rows,
          before.rows,
        );
        const save = (settings) =>
          as("authenticated", admin, (tx) =>
            tx.query("update brelu_settings set data=$1 where id=1", [
              JSON.stringify(settings),
            ]),
          );
        const changed = {
          ...defaultSettings,
          instagram: "",
          whatsapp: "5512999990000",
        };
        await save(changed);
        await assert.rejects(
          save({ ...changed, privateNote: "privado" }),
          /brelu_settings_fields/,
        );
        await assert.rejects(
          save({ ...changed, whatsapp: "https:\/\/example.com" }),
          /brelu_settings_fields/,
        );
        await assert.rejects(
          as("anon", null, (tx) =>
            tx.query("update brelu_settings set data='{}' where id=1"),
          ),
          /permission denied/,
        );
        const r = await as("anon", null, (tx) =>
          tx.query("select data from brelu_settings where id=1"),
        );
        assert.deepEqual(r.rows[0].data, changed);
        await save({ ...changed, whatsapp: "" });
      },
    );
  } finally {
    await db.close();
  }
});
