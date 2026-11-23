import React, { useEffect, useRef } from "react";
import { calculate, money } from "./pricing.js";
import { groups } from "./fields.js";
import { normalizeNotes } from "./paintNotes.js";

export default function PieceDetails({ piece, onClose, onEdit }) {
  const dialog = useRef(null);
  const result = calculate(piece.values);
  const notes = normalizeNotes(piece.paintNotes);
  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    const element = dialog.current;
    element.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="piece-dialog"
      aria-labelledby="piece-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="piece-dialog-content">
        <header className="dialog-heading">
          <div>
            <h2 id="piece-title">{piece.values.name}</h2>
            <p>
              {piece.values.category} · {piece.values.version} ·{" "}
              {piece.values.channel}
            </p>
          </div>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Fechar detalhes"
          >
            ×
          </button>
        </header>
        {piece.photo && (
          <img
            className="piece-hero"
            src={piece.photo}
            alt={piece.values.name}
          />
        )}
        <div className="detail-totals">
          {[
            ["Preço sugerido", "price"],
            ["Custo de produção", "cost"],
            ["Taxas e frete", "fees"],
            ["Lucro estimado", "profit"],
            ["Preço mínimo", "minimum"],
          ].map(([label, key]) => (
            <div key={key}>
              <span>{label}</span>
              <strong>{money(result[key])}</strong>
            </div>
          ))}
        </div>
        <h3>Composição do custo por peça</h3>
        <dl className="detail-list">
          {Object.entries(result.parts).map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{money(value)}</dd>
            </div>
          ))}
        </dl>
        <h3>Ficha de pintura</h3>
        {[
          ["paints", "Tintas usadas"],
          ["mixtures", "Misturas de cores"],
          ["text", "Anotações"],
        ].map(([key, label]) => (
          <section className="detail-notes" key={key}>
            <h4>{label}</h4>
            <p>{notes[key] || "Ainda sem registro."}</p>
          </section>
        ))}
        <div className="notes-images">
          {notes.images.map((image) => (
            <figure key={image.id}>
              <img
                src={image.src}
                alt={image.caption || "Referência de pintura"}
              />
              {image.caption && <figcaption>{image.caption}</figcaption>}
            </figure>
          ))}
        </div>
        <details>
          <summary>Todos os dados do cálculo</summary>
          {Object.entries(groups).map(([key, fields]) => (
            <dl className="detail-list" key={key}>
              {fields.map(([name, label]) => (
                <div key={name}>
                  <dt>{label}</dt>
                  <dd>{piece.values[name]}</dd>
                </div>
              ))}
            </dl>
          ))}
        </details>
        <div className="dialog-actions">
          <button className="primary" onClick={onEdit}>
            Editar peça
          </button>
          <button onClick={onClose}>Fechar</button>
        </div>
      </div>
    </dialog>
  );
}
