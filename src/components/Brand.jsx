import React from "react";
export default function Brand({ compact = false }) {
  return (
    <a
      className={"brand-link " + (compact ? "compact" : "")}
      href="#/"
      aria-label="Brelu Art — início"
    >
      <img src={import.meta.env.BASE_URL + "brelu-art.png"} alt="" />
      <span>
        brelu<span className="brand-art">art</span>
        <small>PEÇAS COM PERSONALIDADE</small>
      </span>
    </a>
  );
}
