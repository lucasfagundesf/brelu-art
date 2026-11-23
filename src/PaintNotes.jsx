import React, { useEffect, useRef, useState } from "react";
import { resizePhoto } from "./storage.js";

export default function PaintNotes({ notes, setDraft, notify }) {
  const [uploading, setUploading] = useState(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  function change(key, value) {
    setDraft((old) => ({
      ...old,
      paintNotes: { ...old.paintNotes, [key]: value },
    }));
  }
  async function upload(event) {
    const files = Array.from(event.target.files);
    event.target.value = "";
    if (!files.length) return;
    setUploading(true);
    try {
      const images = [];
      for (const file of files) {
        images.push({
          id: crypto.randomUUID(),
          src: await resizePhoto(file),
          caption: "",
        });
      }
      if (active.current)
        setDraft((old) => ({
          ...old,
          paintNotes: {
            ...old.paintNotes,
            images: [...old.paintNotes.images, ...images],
          },
        }));
    } catch (error) {
      if (active.current) notify(error.message);
    } finally {
      if (active.current) setUploading(false);
    }
  }
  return (
    <section className="panel paint-notes">
      <h2>Ficha de pintura</h2>
      <p className="hint">
        Registre as tintas e receitas para repetir o acabamento desta peça.
      </p>
      {[
        ["paints", "Tintas usadas", "Marca, linha, cor e onde foi aplicada…"],
        [
          "mixtures",
          "Misturas de cores",
          "Ex.: violeta — 2 partes de magenta + 1 de ultramar…",
        ],
        [
          "text",
          "Anotações",
          "Ordem das camadas, diluição, pincéis, aerógrafo e acabamento…",
        ],
      ].map(([key, label, placeholder]) => (
        <label key={key}>
          {label}
          <textarea
            rows={4}
            value={notes[key]}
            placeholder={placeholder}
            onChange={(event) => change(key, event.target.value)}
          />
        </label>
      ))}
      <label className="notes-upload">
        Adicionar imagens de referência
        <input
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp"
          disabled={uploading}
          onChange={upload}
        />
      </label>
      <p className="hint" role="status">
        {uploading
          ? "Preparando imagens…"
          : "JPG, PNG ou WebP de até 10 MB por arquivo. As imagens são reduzidas para economizar espaço."}
      </p>
      <div className="notes-images">
        {notes.images.map((image) => (
          <figure key={image.id}>
            <img
              src={image.src}
              alt={image.caption || "Referência de pintura"}
            />
            <label>
              Legenda
              <input
                value={image.caption}
                onChange={(event) =>
                  change(
                    "images",
                    notes.images.map((item) =>
                      item.id === image.id
                        ? { ...item, caption: event.target.value }
                        : item,
                    ),
                  )
                }
              />
            </label>
            <button
              type="button"
              onClick={() =>
                change(
                  "images",
                  notes.images.filter((item) => item.id !== image.id),
                )
              }
            >
              Remover imagem
            </button>
          </figure>
        ))}
      </div>
      <p className="hint">
        Clique em Atualizar peça ou Salvar no catálogo para incluir esta ficha
        no backup.
      </p>
    </section>
  );
}
