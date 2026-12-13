import React from "react";
import { money } from "../pricing.js";
import {
  availabilityLabels,
  priceFrom,
  productLink,
  safeImage,
} from "../domain/catalog.js";
import Icon from "./Icons.jsx";
export default function ProductCard({ product }) {
  const src = safeImage(product.photo) || safeImage(product.gallery[0]?.src);
  return (
    <article className="product-card">
      <a
        href={productLink(product)}
        className="product-picture"
        aria-label={"Ver " + product.name}
      >
        {src ? (
          <img src={src} alt={product.name} loading="lazy" />
        ) : (
          <Icon name="box" size={50} />
        )}
        <span className={"availability " + product.availability}>
          {product.kind === "portfolio"
            ? "Feito sob medida"
            : availabilityLabels[product.availability]}
        </span>
      </a>
      <div className="product-meta">
        <span>{product.category}</span>
        <span>{product.dimensions}</span>
      </div>
      <h3>
        <a href={productLink(product)}>{product.name}</a>
      </h3>
      <div className="product-card-bottom">
        <span>
          {product.kind === "portfolio" ? (
            "Conheça este projeto"
          ) : (
            <>
              {product.variants.length > 1 && <small>A partir de </small>}
              <strong>{money(priceFrom(product))}</strong>
            </>
          )}
        </span>
        <a className="text-link" href={productLink(product)}>
          Ver detalhes
        </a>
      </div>
    </article>
  );
}
