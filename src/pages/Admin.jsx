import React, { useEffect, useRef, useState } from "react";
import Login from "./Login.jsx";
import ShopSettings from "./ShopSettings.jsx";
import Calculator from "../Calculator.jsx";
import Catalog from "../Catalog.jsx";
import Expenses from "../Expenses.jsx";
import CommerceFields from "../components/CommerceFields.jsx";
import Brand from "../components/Brand.jsx";
import Icon from "../components/Icons.jsx";
import {
  emptyDraft,
  downloadBackup,
  validateData,
  read,
  dataKey,
} from "../storage.js";
import { normalizeNotes } from "../paintNotes.js";
import {
  blankCommerce,
  defaultSettings,
  normalizeCommerce,
  validatePublication,
} from "../domain/catalog.js";
import { normalize, calculate } from "../pricing.js";
import { defaults } from "../fields.js";
import { supabase, demoMode } from "../services/client.js";
import * as repository from "../services/repository.js";

const pages = {
  overview: ["Visão geral", "grid"],
  pieces: ["Minhas peças", "box"],
  editor: ["Precificar peça", "calculator"],
  expenses: ["Gastos do ateliê", "brush"],
  settings: ["Vitrine e contato", "settings"],
};
export default function Admin({ notify, onChange }) {
  const [user, setUser] = useState(null),
    [authLoading, setAuthLoading] = useState(!demoMode && Boolean(supabase));
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [page, setPage] = useState("overview"),
    [editorTab, setEditorTab] = useState("costs");
  const [draft, setDraft] = useState(emptyDraft),
    [draftStatus, setDraftStatus] = useState(""),
    [dirty, setDirty] = useState(false);
  const locked = useRef(false),
    importInput = useRef(null);
  const [restoreStep, setRestoreStep] = useState(null);
  const [catalogVersion, setCatalogVersion] = useState(0);
  const restoreDialog = useRef(null);
  useEffect(() => {
    setRestoreStep(null);
  }, [user?.id]);
  useEffect(() => {
    const dialog = restoreDialog.current;
    if (!dialog) return;
    if (restoreStep && !dialog.open) dialog.showModal();
    if (!restoreStep && dialog.open) dialog.close();
  }, [restoreStep]);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (active) {
        setUser(error ? null : data.session?.user || null);
        setAuthLoading(false);
      }
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setUser(session?.user || null);
        setAuthLoading(false);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (!user) {
      setData(null);
      return;
    }
    let active = true;
    setData(null);
    setError("");
    repository
      .loadPrivate()
      .then((next) => {
        if (!active) return;
        setData({ ...next, settings: next.settings || defaultSettings });
        const saved = readSession(user.id);
        if (saved) {
          setDraft(saved);
          setDirty(saved.pendingChanges ?? true);
        } else setDraft(emptyDraft());
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);
  function readSession(id) {
    try {
      const saved = JSON.parse(sessionStorage.getItem("brelu-draft-v2:" + id));
      return saved?.values
        ? {
            ...emptyDraft(),
            ...saved,
            paintNotes: normalizeNotes(saved.paintNotes),
            commerce: { ...blankCommerce(), ...saved.commerce },
          }
        : null;
    } catch {
      return null;
    }
  }
  useEffect(() => {
    if (!user || !data) return;
    try {
      sessionStorage.setItem(
        "brelu-draft-v2:" + user.id,
        JSON.stringify({ ...draft, pendingChanges: dirty }),
      );
      setDraftStatus("Rascunho salvo nesta sessão");
    } catch {
      setDraftStatus(
        "Rascunho sem espaço. Salve a peça para não perder alterações.",
      );
    }
  }, [draft, dirty, user?.id, Boolean(data)]);
  useEffect(() => {
    const warn = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const editDraft = (updater) => {
    setDraft(updater);
    setDirty(true);
  };
  async function mutate(action, success) {
    if (locked.current) return false;
    locked.current = true;
    setBusy(true);
    try {
      await action();
      const next = await repository.loadPrivate();
      setData({ ...next, settings: next.settings || defaultSettings });
      onChange();
      notify(success);
      return true;
    } catch (e) {
      notify("Não foi possível concluir: " + e.message);
      return false;
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }
  async function save() {
    try {
      if (!draft.values.name.trim()) throw Error("Informe o nome da peça.");
      const values = normalize({
        ...draft.values,
        name: draft.values.name.trim(),
      });
      for (const key of Object.keys(defaults))
        values[key] = Number(values[key]);
      calculate(draft.values);
      const piece = {
        id: draft.editing || crypto.randomUUID(),
        values,
        photo: draft.photo,
        paintNotes: normalizeNotes(draft.paintNotes),
        commerce: normalizeCommerce(draft.commerce),
        updated: new Date().toISOString(),
      };
      validatePublication(piece);
      if (
        await mutate(
          () => repository.savePiece(piece),
          piece.commerce.published
            ? "Peça salva e vitrine atualizada."
            : "Peça salva no painel.",
        )
      ) {
        setDraft((old) => ({
          ...old,
          editing: piece.id,
          commerce: piece.commerce,
        }));
        setDirty(false);
      }
    } catch (e) {
      notify(e.message);
    }
  }
  function openPiece(piece, copy = false, tab = "costs") {
    if (dirty && !confirm("Trocar de peça e descartar o rascunho atual?"))
      return;
    setDraft({
      values: {
        ...piece.values,
        name: piece.values.name + (copy ? " · cópia" : ""),
      },
      photo: piece.photo,
      paintNotes: normalizeNotes(piece.paintNotes),
      commerce: {
        ...normalizeCommerce(piece.commerce),
        ...(copy ? { published: false, featured: false } : {}),
      },
      session: crypto.randomUUID(),
      editing: copy ? null : piece.id,
    });
    setDirty(copy);
    setEditorTab(tab);
    setPage("editor");
    window.scrollTo(0, 0);
  }
  function newPiece() {
    if (dirty && !confirm("Descartar o rascunho e começar outra peça?")) return;
    setDraft(emptyDraft());
    setDirty(false);
    setPage("editor");
    setEditorTab("costs");
  }
  async function removePiece(piece) {
    if (!confirm("Excluir “" + piece.values.name + "” do painel e da vitrine?"))
      return;
    if (
      await mutate(() => repository.deletePiece(piece.id), "Peça excluída.")
    ) {
      if (draft.editing === piece.id) {
        setDraft(emptyDraft());
        setDirty(false);
      }
    }
  }
  function reviewBackup(raw) {
    if (raw.format !== "atelie-v1")
      throw Error("Selecione um backup da Brelu Art.");
    if (raw.schemaVersion && raw.schemaVersion > 3)
      throw Error("Este backup pertence a uma versão mais nova da Brelu.");
    const next = validateData(raw);
    setRestoreStep({ phase: "review", next, copyRequested: false });
  }
  function saveCurrentCopy() {
    try {
      downloadBackup(data, true);
      setRestoreStep({ ...restoreStep, copyRequested: true });
    } catch {
      setRestoreStep({
        phase: "error",
        message: "Falha ao gerar a cópia. A importação não foi iniciada.",
      });
    }
  }
  async function applyBackup() {
    if (locked.current || !restoreStep?.copyRequested) return;
    const { next } = restoreStep;
    locked.current = true;
    setBusy(true);
    setRestoreStep({ phase: "progress", message: "Importando os registros…" });
    let saved = false;
    try {
      await repository.importData({
        ...next,
        settings: next.settings || data.settings,
      });
      saved = true;
      setDraft(emptyDraft());
      setDirty(false);
      onChange();
      setRestoreStep({
        phase: "progress",
        message: "Conferindo os registros salvos…",
      });
      const restored = await repository.loadPrivate();
      setData({ ...restored, settings: restored.settings || defaultSettings });
      setCatalogVersion((v) => v + 1);
      setPage("pieces");
      for (const key of ["pieces", "expenses"]) {
        const ids = new Set(restored[key].map((item) => item.id));
        if (
          ids.size !== next[key].length ||
          next[key].some((item) => !ids.has(item.id))
        )
          throw Error("Os registros lidos diferem dos registros do arquivo.");
      }
      const published = restored.pieces.filter(
        (p) => p.commerce.published,
      ).length;
      setRestoreStep({
        phase: "done",
        message: `Peças cadastradas · ${restored.pieces.length}. Gastos · ${restored.expenses.length}. Na vitrine · ${published}.`,
      });
      window.scrollTo(0, 0);
    } catch (err) {
      const reason = err.message || "Sem resposta do servidor.";
      setRestoreStep({
        phase: "error",
        message: saved
          ? "O banco aceitou o backup, mas a conferência falhou. Recarregue o painel antes de repetir a operação. " +
            reason
          : /DELETE requires a WHERE clause/i.test(reason)
            ? "O banco exige uma condição de exclusão. Execute supabase/corrigir-importacao-brelu.sql no SQL Editor do Supabase. " +
              reason
            : "Não foi possível confirmar a gravação. Confira os registros antes de tentar novamente. " +
              reason,
      });
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }
  async function importFile(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 25 * 1024 * 1024)
        throw Error("O limite de importação é 25 MB.");
      reviewBackup(JSON.parse(await file.text()));
    } catch (error) {
      setRestoreStep({
        phase: "error",
        message:
          error instanceof SyntaxError
            ? "Selecione um arquivo JSON válido da Brelu."
            : error.message,
      });
    }
  }
  async function migrateLocal() {
    try {
      const old = read(dataKey, null);
      if (!old) throw Error("Nenhum dado antigo encontrado neste navegador.");
      reviewBackup({ ...old, format: "atelie-v1" });
    } catch (e) {
      setRestoreStep({ phase: "error", message: e.message });
    }
  }
  async function logout() {
    if (dirty && !confirm("Sair e descartar o rascunho não salvo?")) return;
    try {
      if (supabase) {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      }
      sessionStorage.removeItem("brelu-draft-v2:" + user.id);
      setData(null);
      setUser(null);
      setDraft(emptyDraft());
      setDirty(false);
    } catch {
      notify("Não foi possível sair. Tente novamente.");
    }
  }
  if (authLoading)
    return (
      <div className="loading-state" role="status">
        Verificando acesso…
      </div>
    );
  if (!user)
    return (
      <Login onDemo={() => setUser({ id: "demo", email: "Demonstração" })} />
    );
  if (error)
    return (
      <div className="loading-state">
        <h1>Não foi possível abrir o ateliê</h1>
        <p role="alert">{error}</p>
        <button className="button primary" onClick={() => location.reload()}>
          Tentar novamente
        </button>
        <button className="button secondary" onClick={logout}>
          Sair
        </button>
      </div>
    );
  if (!data)
    return (
      <div className="loading-state" role="status">
        Carregando suas peças…
      </div>
    );
  const published = data.pieces.filter((p) => p.commerce.published);
  return (
    <div className="admin-shell">
      <dialog
        className="restore-dialog"
        ref={restoreDialog}
        aria-labelledby="restore-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!busy) setRestoreStep(null);
        }}
      >
        {restoreStep && (
          <>
            <span className="eyebrow">BRELU ART · BACKUP</span>
            <h2 id="restore-title">
              {
                {
                  review: "Conferir importação",
                  progress: "Importação em andamento",
                  done: "Backup importado",
                  error: "Verifique a importação",
                }[restoreStep.phase]
              }
            </h2>
            {restoreStep.phase === "review" ? (
              <>
                <p>
                  Os dados do arquivo substituirão todas as peças e gastos do
                  painel.{" "}
                  {dirty && "O rascunho em edição também será descartado."}
                </p>
                <table>
                  <thead>
                    <tr>
                      <th>Registros</th>
                      <th>Atuais</th>
                      <th>Após importar</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th>Peças</th>
                      <td>{data.pieces.length}</td>
                      <td>{restoreStep.next.pieces.length}</td>
                    </tr>
                    <tr>
                      <th>Gastos</th>
                      <td>{data.expenses.length}</td>
                      <td>{restoreStep.next.expenses.length}</td>
                    </tr>
                    <tr>
                      <th>Na vitrine</th>
                      <td>{published.length}</td>
                      <td>
                        {
                          restoreStep.next.pieces.filter(
                            (p) => p.commerce.published,
                          ).length
                        }
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p>
                  {restoreStep.copyRequested
                    ? "Confira se a cópia foi salva. Só confirme se quiser substituir os dados atuais."
                    : "Salve uma cópia dos dados atuais. Depois, volte aqui para confirmar a importação."}
                </p>
                <div className="restore-actions">
                  <button
                    className="button secondary"
                    onClick={() => setRestoreStep(null)}
                  >
                    Cancelar
                  </button>
                  <button
                    key={String(restoreStep.copyRequested)}
                    className={
                      restoreStep.copyRequested
                        ? "button secondary"
                        : "button primary"
                    }
                    onClick={saveCurrentCopy}
                  >
                    {restoreStep.copyRequested
                      ? "Baixar de novo"
                      : "Salvar cópia atual"}
                  </button>
                  {restoreStep.copyRequested && (
                    <button className="button primary" onClick={applyBackup}>
                      Confirmar importação
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <p role={restoreStep.phase === "error" ? "alert" : "status"}>
                  {restoreStep.message}
                </p>
                {!busy && (
                  <div className="restore-actions">
                    <button
                      className="button primary"
                      onClick={() => setRestoreStep(null)}
                    >
                      {restoreStep.phase === "done"
                        ? "Ver minhas peças"
                        : "Fechar"}
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </dialog>
      <aside className="admin-sidebar">
        <Brand compact />
        <div className="sidebar-label">SEU ATELIÊ</div>
        <nav aria-label="Menu administrativo">
          {Object.entries(pages).map(([key, [label, icon]]) => (
            <button
              key={key}
              className={page === key ? "active" : ""}
              onClick={() => setPage(key)}
            >
              <Icon name={icon} size={18} />
              {label}
              {key === "pieces" && <span>{data.pieces.length}</span>}
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <a
            className="button secondary"
            href="#/"
            onClick={(e) => {
              if (
                dirty &&
                !confirm(
                  "Abrir a vitrine? Seu rascunho continuará nesta sessão.",
                )
              )
                e.preventDefault();
            }}
          >
            Ver minha vitrine
          </a>
          <button onClick={() => downloadBackup(data)}>Exportar backup</button>
          <button disabled={busy} onClick={() => importInput.current.click()}>
            Importar backup
          </button>
          <input
            ref={importInput}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={importFile}
          />
          <button onClick={logout}>Sair da conta</button>
          <small>{demoMode ? "Dados de demonstração" : user.email}</small>
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <span>
            <Icon name="lock" size={14} /> Painel administrativo
          </span>
          <span>
            {busy
              ? "Salvando…"
              : demoMode
                ? "Demonstração local"
                : "Conectado ao ateliê"}
          </span>
        </header>
        <div className="admin-heading">
          <div>
            <span className="eyebrow">BRELU ART · GESTÃO</span>
            <h1>{pages[page][0]}</h1>
            <p>
              {page === "editor"
                ? (dirty ? "Alterações ainda não salvas. " : "") + draftStatus
                : "Seu processo criativo, organizado em um só lugar."}
            </p>
          </div>
          {page !== "editor" && (
            <button className="button primary" onClick={newPiece}>
              <Icon name="plus" size={17} /> Nova peça
            </button>
          )}
        </div>
        <fieldset disabled={busy} className="admin-workspace">
          {page === "overview" && (
            <>
              <div className="admin-stats">
                <div>
                  <span>Peças cadastradas</span>
                  <strong>{data.pieces.length}</strong>
                </div>
                <div>
                  <span>Na vitrine</span>
                  <strong>{published.length}</strong>
                </div>
                <div>
                  <span>Rascunhos</span>
                  <strong>{data.pieces.length - published.length}</strong>
                </div>
              </div>
              <section className="welcome-panel">
                <div>
                  <span className="eyebrow">DA BANCADA PARA A VITRINE</span>
                  <h2>
                    Crie. Calcule.
                    <br />
                    Compartilhe com o mundo.
                  </h2>
                  <p>
                    Cadastre a peça, confira seus custos e prepare as
                    informações de venda. Você decide quando ela aparece no
                    catálogo.
                  </p>
                  <button className="button cream" onClick={newPiece}>
                    Cadastrar uma criação
                  </button>
                </div>
                <img src={import.meta.env.BASE_URL + "brelu-art.png"} alt="" />
              </section>
              <section className="panel">
                <h2>Suas últimas criações</h2>
                {data.pieces.length ? (
                  data.pieces.slice(0, 5).map((p) => (
                    <button
                      className="recent-piece"
                      key={p.id}
                      onClick={() => openPiece(p, false, "commerce")}
                    >
                      <span>
                        {p.photo ? (
                          <img src={p.photo} alt="" />
                        ) : (
                          <Icon name="box" />
                        )}
                        <strong>{p.values.name}</strong>
                      </span>
                      <span
                        className={
                          "publication-status " +
                          (p.commerce.published ? "live" : "")
                        }
                      >
                        {p.commerce.published ? "Publicado" : "Rascunho"}
                      </span>
                    </button>
                  ))
                ) : (
                  <p>
                    Seu ateliê está pronto para receber a primeira peça. Você
                    também pode importar o backup da versão anterior.
                  </p>
                )}
              </section>
              {read(dataKey, null) && (
                <section className="panel">
                  <h2>Encontramos dados da versão anterior</h2>
                  <p>
                    Você pode migrar os registros deste navegador. O conteúdo
                    original será preservado.
                  </p>
                  <button className="button secondary" onClick={migrateLocal}>
                    Importar dados deste navegador
                  </button>
                </section>
              )}
            </>
          )}
          {page === "pieces" && (
            <Catalog
              key={catalogVersion}
              pieces={data.pieces}
              onOpen={openPiece}
              onNew={newPiece}
              onDelete={removePiece}
              onSale={(p) => openPiece(p, false, "commerce")}
            />
          )}
          {page === "editor" && (
            <>
              <div className="editor-tabs">
                <button
                  className={editorTab === "costs" ? "active" : ""}
                  onClick={() => setEditorTab("costs")}
                >
                  Produção e pintura
                </button>
                <button
                  className={editorTab === "commerce" ? "active" : ""}
                  onClick={() => setEditorTab("commerce")}
                >
                  Informações de venda
                </button>
              </div>
              {editorTab === "costs" ? (
                <Calculator
                  key={draft.session}
                  draft={draft}
                  setDraft={editDraft}
                  save={save}
                  reset={newPiece}
                  notify={notify}
                />
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    save();
                  }}
                >
                  <CommerceFields
                    key={draft.session}
                    draft={draft}
                    setDraft={editDraft}
                    notify={notify}
                  />
                  <div className="save-bar">
                    <span>
                      {draft.commerce.published
                        ? "Ao salvar, as informações serão publicadas."
                        : "Esta peça ficará como rascunho."}
                    </span>
                    <button className="button primary">
                      {draft.editing ? "Salvar alterações" : "Salvar peça"}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
          {page === "expenses" && (
            <Expenses
              expenses={data.expenses}
              onAdd={(item) =>
                mutate(() => repository.saveExpense(item), "Gasto registrado.")
              }
              onDelete={(item) => {
                if (confirm("Excluir este gasto?"))
                  mutate(
                    () => repository.deleteExpense(item.id),
                    "Gasto excluído.",
                  );
              }}
            />
          )}
          {page === "settings" && (
            <ShopSettings
              key={catalogVersion}
              settings={data.settings}
              busy={busy}
              onSave={(settings) =>
                mutate(
                  () => repository.saveSettings(settings),
                  "Informações da vitrine atualizadas.",
                )
              }
            />
          )}
        </fieldset>
        <footer className="admin-footer">
          Brelu Art · Versão 2.1 · React + JavaScript
        </footer>
      </main>
    </div>
  );
}
