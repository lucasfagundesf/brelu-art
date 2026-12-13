import React, { useState } from "react";
import { defaultSettings, validateSettings } from "../domain/catalog.js";
import Icon from "../components/Icons.jsx";

export default function ShopSettings({ settings, onSave, busy }) {
  const [draft, setDraft] = useState({ ...defaultSettings, ...settings });
  const [enabled, setEnabled] = useState({
    instagram: Boolean(draft.instagram),
    whatsapp: Boolean(draft.whatsapp),
  });
  const [error, setError] = useState("");
  const fields = [
    ["headline", "Título de abertura"],
    ["description", "Apresentação da vitrine"],
    ["about", "Sobre Lucas e Brenda"],
    ["shipping", "Informações de entrega"],
  ];
  const update = (key, value) => {
    setDraft({ ...draft, [key]: value });
    setError("");
  };
  async function submit(e) {
    e.preventDefault();
    try {
      const next = validateSettings({
        ...draft,
        instagram: enabled.instagram ? draft.instagram : "",
        whatsapp: enabled.whatsapp ? draft.whatsapp : "",
      });
      if (enabled.instagram && !next.instagram)
        throw Error("Informe o @ do Instagram ou desative o canal.");
      if (enabled.whatsapp && !next.whatsapp)
        throw Error("Informe o WhatsApp com DDD ou desative o canal.");
      if (await onSave(next)) setDraft(next);
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <form className="panel settings-form" onSubmit={submit}>
      <h2>Canais de atendimento</h2>
      <p className="muted">
        Escolha como receber os pedidos. Os contatos ativos ficam públicos. Ao
        salvar, os contatos desativados são removidos da configuração.
      </p>
      <div className="channel-settings">
        {["instagram", "whatsapp"].map((channel) => {
          const ig = channel === "instagram";
          return (
            <section className="channel-option" key={channel}>
              <label className="channel-toggle">
                <Icon name={channel} />
                {ig ? "Instagram" : "WhatsApp"}
                <input
                  type="checkbox"
                  role="switch"
                  checked={enabled[channel]}
                  onChange={(event) => {
                    setEnabled({ ...enabled, [channel]: event.target.checked });
                    setError("");
                  }}
                />
              </label>
              {enabled[channel] && (
                <label>
                  {ig ? "Perfil do Instagram" : "WhatsApp comercial com DDD"}
                  <input
                    type={ig ? "text" : "tel"}
                    required
                    maxLength={ig ? 31 : 24}
                    placeholder={ig ? "@breluart" : "(12) 9XXXX-XXXX"}
                    value={draft[channel]}
                    onChange={(event) => update(channel, event.target.value)}
                  />
                </label>
              )}
              <p>
                {ig
                  ? "O cliente copia a mensagem e cola no Direct."
                  : "O cliente abre a conversa com o texto preenchido. Use um número brasileiro."}
              </p>
            </section>
          );
        })}
      </div>
      {!enabled.instagram && !enabled.whatsapp && (
        <p role="status">
          Os pedidos e os links de contato ficarão pausados até você ativar um
          canal.
        </p>
      )}
      <h3>Mensagem de encomenda</h3>
      <p className="muted">
        A Brelu inclui a referência, o nome, a opção escolhida, o preço de venda
        e as observações do cliente.
      </p>
      <label>
        Saudação
        <input
          value={draft.messageIntro}
          required
          maxLength={120}
          onChange={(e) => update("messageIntro", e.target.value)}
        />
      </label>
      <label>
        Frase final (opcional)
        <textarea
          rows={2}
          placeholder="Deixe em branco para adaptar a pergunta à disponibilidade de cada peça."
          value={draft.messageEnding}
          maxLength={240}
          onChange={(e) => update("messageEnding", e.target.value)}
        />
      </label>
      <h3>Textos da vitrine</h3>
      {fields.map(([key, label]) => (
        <label key={key}>
          {label}
          {key === "headline" ? (
            <input
              required
              value={draft[key]}
              maxLength={160}
              onChange={(e) => update(key, e.target.value)}
            />
          ) : (
            <textarea
              required
              rows={4}
              maxLength={6000}
              value={draft[key]}
              onChange={(e) => update(key, e.target.value)}
            />
          )}
        </label>
      ))}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button className="button primary" disabled={busy}>
        {busy ? "Salvando…" : "Salvar informações da vitrine"}
      </button>
    </form>
  );
}
