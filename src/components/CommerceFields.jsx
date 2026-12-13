import React, { useState } from "react";
import { blankCommerce, availabilityLabels } from "../domain/catalog.js";
import { calculate, money } from "../pricing.js";
import { resizePhoto } from "../storage.js";
import Icon from "./Icons.jsx";
export default function CommerceFields({ draft, setDraft, notify }) {
  const c = draft.commerce || blankCommerce();
  const [uploading, setUploading] = useState(false);
  const update = (key, value) =>
    setDraft((old) => ({
      ...old,
      commerce: { ...blankCommerce(), ...old.commerce, [key]: value },
    }));
  const updateVariant = (id, key, value) =>
    update(
      "variants",
      c.variants.map((v) => (v.id === id ? { ...v, [key]: value } : v)),
    );
  let suggested;
  try {
    suggested = calculate(draft.values).price;
  } catch {}
  async function upload(e) {
    const files = Array.from(e.target.files);
    e.target.value = "";
    if (!files.length) return;
    if (files.length + c.gallery.length > 8) {
      notify("Use no máximo 8 fotos na galeria.");
      return;
    }
    setUploading(true);
    try {
      const images = await Promise.all(
        files.map(async (file) => ({
          id: crypto.randomUUID(),
          src: await resizePhoto(file),
          alt: "",
        })),
      );
      setDraft((old) => ({
        ...old,
        commerce: {
          ...old.commerce,
          gallery: [...old.commerce.gallery, ...images],
        },
      }));
    } catch (error) {
      notify(error.message);
    } finally {
      setUploading(false);
    }
  }
  return (
    <div className="commerce-fields">
      <section className="panel">
        <div className="sectiontitle">
          <div>
            <h2>O que o cliente vai ver</h2>
            <p>
              Use fotos reais da peça que será vendida e descreva o acabamento.
            </p>
          </div>
        </div>
        <label>
          Nome do produto
          <input
            required
            value={draft.values.name}
            maxLength={100}
            onChange={(e) =>
              setDraft((old) => ({
                ...old,
                values: { ...old.values, name: e.target.value },
              }))
            }
          />
        </label>
        <div className="fields two">
          <label>
            Exibir em
            <select
              value={c.kind}
              onChange={(e) => update("kind", e.target.value)}
            >
              <option value="product">Catálogo de produtos</option>
              <option value="portfolio">Galeria de personalizados</option>
            </select>
          </label>
          <label>
            Disponibilidade
            <select
              value={c.availability}
              onChange={(e) => update("availability", e.target.value)}
            >
              {Object.entries(availabilityLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Descrição para o cliente
          <textarea
            rows={5}
            maxLength={6000}
            placeholder="Conte o que torna esta peça especial e o que acompanha o produto."
            value={c.description}
            onChange={(e) => update("description", e.target.value)}
          />
        </label>
        <div className="fields two">
          <label>
            Medidas
            <input
              placeholder="Ex.: 21 cm de altura, com a base"
              value={c.dimensions}
              onChange={(e) => update("dimensions", e.target.value)}
            />
          </label>
          <label>
            Material
            <input
              placeholder="Ex.: PLA com pintura acrílica"
              value={c.material}
              onChange={(e) => update("material", e.target.value)}
            />
          </label>
        </div>
        <label>
          Prazo de produção
          <input
            placeholder="Ex.: 15 a 20 dias úteis após a confirmação"
            value={c.leadTime}
            onChange={(e) => update("leadTime", e.target.value)}
          />
        </label>
        <label>
          Cuidados com a peça
          <textarea
            rows={3}
            value={c.care}
            onChange={(e) => update("care", e.target.value)}
          />
        </label>
      </section>
      {c.kind === "product" && (
        <section className="panel">
          <h2>Preço e opções de venda</h2>
          <p className="muted">
            Este é o preço aprovado por vocês. A calculadora não altera esse
            valor automaticamente.
          </p>
          <div className="fields two">
            <label>
              Preço de venda (R$)
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={c.price}
                onChange={(e) => update("price", e.target.value)}
              />
            </label>
            <div className="suggested-price">
              <span>Sugestão da calculadora</span>
              <strong>
                {suggested !== undefined
                  ? money(suggested)
                  : "Revise os custos"}
              </strong>
              <button
                className="text-link"
                type="button"
                disabled={suggested === undefined}
                onClick={() => update("price", Number(suggested.toFixed(2)))}
              >
                Usar este valor
              </button>
            </div>
          </div>
          <h3>Tamanhos ou acabamentos</h3>
          <p className="muted">
            Se adicionar opções, seus preços substituem o preço único acima.
          </p>
          {c.variants.map((v) => (
            <div className="variant-editor" key={v.id}>
              <label>
                Opção
                <input
                  placeholder="21 cm · Pintada"
                  value={v.label}
                  onChange={(e) => updateVariant(v.id, "label", e.target.value)}
                  required
                />
              </label>
              <label>
                Preço (R$)
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={v.price}
                  onChange={(e) => updateVariant(v.id, "price", e.target.value)}
                />
              </label>
              <button
                type="button"
                className="icon-button"
                aria-label={"Remover opção " + (v.label || "sem nome")}
                onClick={() =>
                  update(
                    "variants",
                    c.variants.filter((x) => x.id !== v.id),
                  )
                }
              >
                <Icon name="close" />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="button secondary"
            disabled={c.variants.length >= 30}
            onClick={() =>
              update("variants", [
                ...c.variants,
                { id: crypto.randomUUID(), label: "", price: "" },
              ])
            }
          >
            <Icon name="plus" size={16} /> Adicionar opção
          </button>
        </section>
      )}
      <section className="panel">
        <h2>Fotos da vitrine</h2>
        <p className="muted">
          A foto principal vem do cadastro da peça. A ficha de pintura permanece
          privada.
        </p>
        <label className="button secondary upload">
          {uploading ? "Preparando fotos…" : "Adicionar fotos à galeria"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            hidden
            disabled={uploading || c.gallery.length >= 8}
            onChange={upload}
          />
        </label>
        <div className="commercial-gallery">
          {c.gallery.map((img) => (
            <figure key={img.id}>
              <img src={img.src} alt={img.alt || "Foto comercial"} />
              <label>
                Descrição da imagem
                <input
                  value={img.alt}
                  onChange={(e) =>
                    update(
                      "gallery",
                      c.gallery.map((x) =>
                        x.id === img.id ? { ...x, alt: e.target.value } : x,
                      ),
                    )
                  }
                />
              </label>
              <button
                type="button"
                className="text-link danger"
                onClick={() =>
                  update(
                    "gallery",
                    c.gallery.filter((x) => x.id !== img.id),
                  )
                }
              >
                Remover foto
              </button>
            </figure>
          ))}
        </div>
        <label>
          Vídeo da peça (opcional)
          <input
            type="url"
            placeholder="Link do YouTube, Instagram ou Vimeo"
            value={c.videoUrl}
            onChange={(e) => update("videoUrl", e.target.value)}
          />
        </label>
      </section>
      <section className="panel publication">
        <h2>Publicação</h2>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={c.published}
            onChange={(e) => update("published", e.target.checked)}
          />
          <span>
            Publicar no catálogo
            <span>A peça só aparece para clientes depois que você salvar.</span>
          </span>
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={c.featured}
            onChange={(e) => update("featured", e.target.checked)}
          />
          <span>Destacar esta criação</span>
        </label>
      </section>
    </div>
  );
}
