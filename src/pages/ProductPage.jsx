import React, { useState } from "react";
import OrderDialog from "../components/OrderDialog.jsx";
import Icon from "../components/Icons.jsx";
import {
  availabilityLabels,
  productReference,
  priceFrom,
  safeImage,
  safeVideo,
} from "../domain/catalog.js";
import { money } from "../pricing.js";
export default function ProductPage({ product, settings, notify }) {
  const [active, setActive] = useState(0),
    [variantId, setVariantId] = useState(product?.variants[0]?.id || ""),
    [ordering, setOrdering] = useState(false),
    [manual, setManual] = useState("");
  if (!product)
    return (
      <main className="wrap not-found">
        <h1>Esta peça não está disponível na vitrine.</h1>
        <p>Ela pode ter sido retirada do catálogo.</p>
        <a className="button primary" href="#/catalogo">
          Voltar ao catálogo
        </a>
      </main>
    );
  const images = [
    ...(safeImage(product.photo)
      ? [{ src: product.photo, alt: product.name }]
      : []),
    ...product.gallery.filter((i) => safeImage(i.src)),
  ];
  const variant = product.variants.find((v) => v.id === variantId);
  async function copy(text, message) {
    try {
      await navigator.clipboard.writeText(text);
      notify(message);
    } catch {
      setManual(text);
      notify("Selecione e copie o texto abaixo.");
    }
  }
  const soldOut =
    product.kind === "product" && product.availability === "unavailable";
  return (
    <main className="wrap product-page">
      <nav className="breadcrumbs" aria-label="Caminho">
        <a href="#/">Início</a>
        <span>/</span>
        <a href={product.kind === "portfolio" ? "#/portfolio" : "#/catalogo"}>
          {product.kind === "portfolio" ? "Personalizados" : "Catálogo"}
        </a>
        <span>/</span>
        <span>{product.name}</span>
      </nav>
      <div className="product-detail-grid">
        <div className="product-gallery">
          <div className="gallery-main">
            {images[active] && (
              <img
                src={images[active].src}
                alt={images[active].alt || product.name}
              />
            )}
          </div>
          {images.length > 1 && (
            <div className="thumbnails">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  aria-label={"Ver foto " + (i + 1)}
                  aria-pressed={active === i}
                >
                  <img src={img.src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <section className="product-info">
          <span className="eyebrow">{product.category} · BRELU ART</span>
          <h1>{product.name}</h1>
          <span className={"availability inline " + product.availability}>
            {product.kind === "portfolio"
              ? "Projeto personalizado"
              : availabilityLabels[product.availability]}
          </span>
          <p className="product-description">{product.description}</p>
          {product.kind === "product" && (
            <>
              <div className="detail-price">
                {money(variant?.price ?? priceFrom(product))}
              </div>
              <p className="price-note">
                Frete consultado à parte no atendimento.
              </p>
              {product.variants.length > 0 && (
                <fieldset className="variant-options">
                  <legend>Escolha sua opção</legend>
                  {product.variants.map((v) => (
                    <label
                      key={v.id}
                      className={v.id === variantId ? "chosen" : ""}
                    >
                      <input
                        type="radio"
                        name="variant"
                        value={v.id}
                        checked={v.id === variantId}
                        onChange={() => setVariantId(v.id)}
                      />
                      <span>{v.label}</span>
                      <strong>{money(v.price)}</strong>
                    </label>
                  ))}
                </fieldset>
              )}
            </>
          )}
          <dl className="specifications">
            {[
              ["Referência", productReference(product.id)],
              ["Medidas", product.dimensions],
              ["Material", product.material],
              ["Acabamento", variant?.label || product.finish],
              [
                "Produção",
                product.availability === "ready"
                  ? "Peça pronta"
                  : product.leadTime,
              ],
            ]
              .filter(([, v]) => v)
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
          <div className="order-box">
            {settings.instagram || settings.whatsapp ? (
              <>
                <button
                  className="button primary"
                  aria-haspopup="dialog"
                  onClick={() => setOrdering(true)}
                >
                  <Icon name="chat" />
                  {soldOut
                    ? "Consultar disponibilidade"
                    : product.kind === "portfolio"
                      ? "Pedir um projeto parecido"
                      : "Encomendar esta peça"}
                </button>
                <small>
                  Você confere a mensagem antes de enviar. O pedido é confirmado
                  no atendimento.
                </small>
              </>
            ) : (
              <p>As encomendas estão pausadas no momento.</p>
            )}
          </div>
          {ordering && (
            <OrderDialog
              product={product}
              variant={variant}
              photo={images[active]?.src}
              settings={settings}
              onClose={() => setOrdering(false)}
            />
          )}
          <button
            className="share-button"
            onClick={() => copy(location.href, "Link da peça copiado.")}
          >
            <Icon name="share" size={17} /> Copiar link desta peça
          </button>
          {manual && (
            <label>
              Texto para copiar
              <textarea
                readOnly
                value={manual}
                onFocus={(e) => e.target.select()}
                rows={4}
              />
            </label>
          )}
        </section>
      </div>
      <div className="product-extra">
        <section>
          <h2>Cuidados com a sua peça</h2>
          <p>{product.care}</p>
        </section>
        <section>
          <h2>Entrega e encomenda</h2>
          <p>{settings.shipping}</p>
          {safeVideo(product.videoUrl) && (
            <a
              className="text-link"
              href={safeVideo(product.videoUrl)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Assistir ao vídeo da peça
            </a>
          )}
        </section>
      </div>
    </main>
  );
}
