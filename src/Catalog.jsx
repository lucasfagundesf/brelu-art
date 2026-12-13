import { productReference } from "./domain/catalog.js";
import PieceDetails from "./PieceDetails.jsx";
import React, { useState } from "react";
import { calculate, money } from "./pricing.js";
export default function Catalog({ pieces, onOpen, onDelete, onNew, onSale }) {
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState(""),
    [version, setVersion] = useState("");
  const rows = pieces.filter(
    (p) =>
      [p.values.name, productReference(p.id)].some((term) =>
        term.toLowerCase().includes(search.trim().toLowerCase()),
      ) &&
      (!version || p.values.version === version),
  );
  return (
    <>
      <div className="toolbar">
        <input
          aria-label="Buscar peça"
          placeholder="Nome ou referência…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Filtrar versão"
          value={version}
          onChange={(e) => setVersion(e.target.value)}
        >
          <option value="">Todas as versões</option>
          <option>Crua</option>
          <option>Pintada</option>
        </select>
        <button className="primary" onClick={onNew}>
          ＋ Nova peça
        </button>
      </div>
      <div className="cards">
        {rows.map((piece) => {
          const v = piece.values,
            r = calculate(v);
          return (
            <article key={piece.id} className="card">
              <div className="cardvisual">
                {piece.photo ? <img src={piece.photo} alt={v.name} /> : "◈"}
              </div>
              <div className="cardbody">
                <span
                  className={
                    "publication-status " +
                    (piece.commerce?.published ? "live" : "")
                  }
                >
                  {piece.commerce?.published ? "Publicado" : "Rascunho"}
                </span>
                <div className="cardmeta">
                  {v.category} · {v.version} · {productReference(piece.id)}
                </div>
                <h3>{v.name}</h3>
                <div className="cardprice">{money(r.price)}</div>
                <p>Preço sugerido · Custo {money(r.cost)}</p>
                <div className="actions">
                  <button onClick={() => setSelected(piece)}>Visualizar</button>
                  <button onClick={() => onOpen(piece, false)}>Produção</button>
                  <button onClick={() => onSale(piece)}>
                    Venda e publicação
                  </button>
                  <button onClick={() => onOpen(piece, true)}>Duplicar</button>
                  <button onClick={() => onDelete(piece)}>Excluir</button>
                </div>
              </div>
            </article>
          );
        })}
        {!rows.length && (
          <div className="empty">
            {pieces.length
              ? "Nenhuma peça encontrada."
              : "Salve sua primeira peça na calculadora para iniciar o catálogo."}
          </div>
        )}
      </div>
      {selected && (
        <PieceDetails
          piece={selected}
          onClose={() => setSelected(null)}
          onEdit={() => {
            onOpen(selected, false);
            setSelected(null);
          }}
        />
      )}
    </>
  );
}
