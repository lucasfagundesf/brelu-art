import React, { useEffect, useRef, useState } from "react";
import {
  contactChannels,
  optionDescription,
  orderMessage,
  priceFrom,
  productReference,
} from "../domain/catalog.js";
import { money } from "../pricing.js";
import Icon from "./Icons.jsx";

export default function OrderDialog({
  product,
  variant,
  photo,
  settings,
  onClose,
}) {
  const dialog = useRef(null);
  const preview = useRef(null);
  const [note, setNote] = useState("");
  const [copyState, setCopyState] = useState("");
  const message = orderMessage(product, variant, note, settings);
  const channels = contactChannels(settings, message);
  const portfolio = product.kind === "portfolio";
  const unavailable = product.availability === "unavailable";

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function openDirect(href) {
    setCopyState("waiting");
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      setCopyState("manual");
      preview.current?.focus();
      preview.current?.select();
      return;
    }
    if (!dialog.current?.open) return;
    setCopyState("copied");
    // A mesma aba evita que o navegador bloqueie uma janela após a cópia.
    window.location.assign(href);
  }

  return (
    <dialog
      className="order-dialog"
      aria-labelledby="order-title"
      ref={dialog}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close();
      }}
    >
      <div className="order-content">
        <header>
          <div>
            <span className="eyebrow">
              <Icon name="spark" size={15} /> Brelu Art
            </span>
            <h2 id="order-title">
              {portfolio
                ? "Seu projeto"
                : unavailable
                  ? "Sua consulta"
                  : "Sua encomenda"}
            </h2>
          </div>
          <button
            className="order-close"
            aria-label="Fechar"
            onClick={() => dialog.current.close()}
          >
            <Icon name="close" />
          </button>
        </header>
        <div className="order-summary">
          {photo && <img src={photo} alt="" />}
          <div>
            <small>{productReference(product.id)}</small>
            <h3>{product.name}</h3>
            <span>{optionDescription(product, variant)}</span>
          </div>
          {!portfolio && (
            <strong>{money(variant?.price ?? priceFrom(product))}</strong>
          )}
        </div>
        <label className="order-note">
          Observações <span>(opcional)</span>
          <textarea
            maxLength={300}
            rows={2}
            placeholder="Quer outra cor ou algum detalhe especial?"
            value={note}
            disabled={copyState === "waiting"}
            onChange={(e) => {
              setNote(e.target.value);
              setCopyState("");
            }}
          />
        </label>
        <div className="message-preview">
          <label htmlFor="order-message">Prévia da mensagem</label>
          <textarea
            id="order-message"
            ref={preview}
            readOnly
            value={message}
            rows={5}
            onFocus={(event) => event.target.select()}
          />
        </div>
        <div className="order-contact">
          {channels.map(({ id, href }) => {
            if (id === "whatsapp")
              return (
                <a
                  key={id}
                  className="button to-whatsapp"
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon name="whatsapp" /> Abrir WhatsApp com a mensagem
                </a>
              );
            if (copyState === "manual" || copyState === "copied")
              return (
                <a
                  key={id}
                  className="button to-instagram"
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon name="instagram" /> Abrir Direct de @
                  {settings.instagram}
                </a>
              );
            return (
              <button
                key={id}
                className="button to-instagram"
                disabled={copyState === "waiting"}
                onClick={() => openDirect(href)}
              >
                <Icon name="instagram" />{" "}
                {copyState === "waiting"
                  ? "Copiando…"
                  : "Copiar e abrir Instagram"}
              </button>
            );
          })}
        </div>
        <p
          role="status"
          className={copyState === "manual" ? "manual-help" : ""}
        >
          {copyState === "manual"
            ? "A cópia automática falhou. Copie a prévia acima e cole no Direct."
            : copyState === "copied"
              ? "Mensagem copiada. Cole no Direct e envie."
              : settings.instagram
                ? "No Instagram, cole a mensagem no Direct e envie."
                : "Revise a mensagem no WhatsApp e toque em enviar."}
        </p>
      </div>
    </dialog>
  );
}
