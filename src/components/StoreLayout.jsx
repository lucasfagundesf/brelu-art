import React from "react";
import Brand from "./Brand.jsx";
import Icon from "./Icons.jsx";
import { contactChannels } from "../domain/catalog.js";
export default function StoreLayout({ settings, children }) {
  const channels = contactChannels(settings);
  return (
    <div className="store">
      <div className="announcement">
        Impressão 3D & pintura artesanal <span>Feito por Lucas e Brenda</span>
      </div>
      <header className="store-header wrap">
        <Brand />
        <nav aria-label="Menu principal">
          <a href="#/catalogo">Catálogo</a>
          <a href="#/portfolio">Personalizados</a>
          <a href="#/sobre">O ateliê</a>
        </nav>
        {channels.length > 0 && (
          <div className="header-contacts">
            {channels.map(({ id, label, href }) => (
              <a
                key={id}
                aria-label={label}
                className="instagram-header"
                href={href}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name={id} />
                <span>
                  {id === "instagram" ? "@" + settings.instagram : label}
                </span>
              </a>
            ))}
          </div>
        )}
      </header>
      {children}
      <footer className="store-footer">
        <div className="wrap footer-grid">
          <Brand />
          <p>
            Uma ideia, muitas possibilidades.
            <br />
            Arte para fazer parte da sua história.
          </p>
          <div>
            {channels.map(({ id, label, href }) => (
              <a
                key={id}
                href={
                  id === "instagram"
                    ? "https://www.instagram.com/" + settings.instagram + "/"
                    : href
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                {label}
              </a>
            ))}
            <a href="#/admin">
              <Icon name="lock" size={14} /> Área do ateliê
            </a>
          </div>
        </div>
        <div className="wrap footer-bottom">
          <span>© {new Date().getFullYear()} Brelu Art</span>
          <span>Feito com calma. Criado com carinho.</span>
        </div>
      </footer>
    </div>
  );
}
