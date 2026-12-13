import React, { useState } from "react";
import ProductCard from "../components/ProductCard.jsx";
import Icon from "../components/Icons.jsx";
import {
  contactChannels,
  priceFrom,
  productLink,
  safeImage,
} from "../domain/catalog.js";
import { money } from "../pricing.js";
function Contacts({ settings, children, styleName }) {
  const channels = contactChannels(settings);
  if (!channels.length) return null;
  return (
    <div className="contact-actions">
      {channels.map(({ id, href, label }) => (
        <a
          key={id}
          className={"button " + styleName}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon name={id} />
          {channels.length > 1 ? label : children}
        </a>
      ))}
    </div>
  );
}

export default function Storefront({ products, settings, route }) {
  const portfolio = route === "/portfolio",
    about = route === "/sobre",
    home = route === "/";
  const [search, setSearch] = useState(""),
    [category, setCategory] = useState("Todas"),
    [availability, setAvailability] = useState("all"),
    [sort, setSort] = useState("featured");
  const source = products.filter(
    (p) => p.kind === (portfolio ? "portfolio" : "product"),
  );
  const categories = ["Todas", ...new Set(source.map((p) => p.category))];
  const fold = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const rows = source
    .filter(
      (p) =>
        (category === "Todas" || p.category === category) &&
        (availability === "all" || p.availability === availability) &&
        fold(p.name + " " + p.description).includes(fold(search)),
    )
    .sort((a, b) =>
      sort === "low"
        ? priceFrom(a) - priceFrom(b)
        : sort === "high"
          ? priceFrom(b) - priceFrom(a)
          : sort === "name"
            ? a.name.localeCompare(b.name, "pt-BR")
            : Number(b.featured) - Number(a.featured),
    );
  const Heading = home ? "h2" : "h1";
  const featured =
    products.find((p) => p.featured && p.kind === "product") || source[0];
  if (about)
    return (
      <main className="wrap about-page">
        <div className="about-image">
          <img
            src={import.meta.env.BASE_URL + "brelu-art.png"}
            alt="Lucas e Brenda, personagens da marca Brelu Art"
          />
        </div>
        <div>
          <span className="eyebrow">POR TRÁS DAS CRIAÇÕES</span>
          <h1>
            Prazer,
            <br />
            somos a Brelu.
          </h1>
          <p className="prose">{settings.about}</p>
          <p>
            Cada projeto passa por escolhas de forma, cor e acabamento. É nesse
            processo que uma ideia ganha personalidade.
          </p>
          <Contacts settings={settings} styleName="primary">
            Converse com a gente
          </Contacts>
        </div>
      </main>
    );
  return (
    <main>
      {home && (
        <section className="hero wrap">
          <div className="hero-copy">
            <span className="eyebrow">
              <Icon name="spark" size={16} /> PEQUENOS DETALHES. GRANDES
              HISTÓRIAS.
            </span>
            <h1>{settings.headline}</h1>
            <p>{settings.description}</p>
            <div className="hero-actions">
              <a className="button primary" href="#/catalogo">
                Explorar as peças
              </a>
              <a className="text-link" href="#/portfolio">
                Tenho uma ideia
              </a>
            </div>
            <div className="hero-signature">
              <span className="small-spark">✳</span> Feito à mão, do nosso
              jeito.
            </div>
          </div>
          <div className="hero-visual">
            {featured ? (
              <>
                <img
                  className="hero-piece"
                  src={
                    safeImage(featured.photo) ||
                    safeImage(featured.gallery[0]?.src)
                  }
                  alt={featured.name}
                />
                <div className="hero-label">
                  <span>NO ATELIÊ</span>
                  <a href={productLink(featured)}>{featured.name}</a>
                  <span>
                    {featured.variants.length > 1 ? "A partir de " : ""}
                    {money(priceFrom(featured))}
                  </span>
                </div>
              </>
            ) : (
              <img
                className="hero-logo"
                src={import.meta.env.BASE_URL + "brelu-art.png"}
                alt="Brelu Art"
              />
            )}
            <span className="round-stamp">
              IMPRESSO EM 3D
              <br />
              <Icon name="spark" size={28} /> PINTADO À MÃO
            </span>
          </div>
        </section>
      )}
      {home && (
        <div className="craft-strip">
          <div className="wrap">
            <span>
              <Icon name="box" /> Impressão 3D
            </span>
            <span>
              <Icon name="brush" /> Pintura artesanal
            </span>
            <span>
              <Icon name="spark" /> Peças com personalidade
            </span>
          </div>
        </div>
      )}
      <section className="wrap collection">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              {portfolio
                ? "UMA IDEIA QUE VIROU PEÇA"
                : "ESCOLHA SUA PRÓXIMA HISTÓRIA"}
            </span>
            <Heading className="section-title">
              {portfolio ? "Feito do seu jeito." : "Conheça nossas criações."}
            </Heading>
          </div>
          <span className="count-label">
            {source.length} {source.length === 1 ? "criação" : "criações"}
          </span>
        </div>
        {portfolio && (
          <p className="section-description">
            Projetos personalizados do ateliê. Use como inspiração e converse
            com a gente sobre a sua ideia.
          </p>
        )}
        <div className="catalog-tools">
          <label className="search-field">
            <Icon name="search" />
            <input
              type="search"
              placeholder="Qual peça você procura?"
              aria-label="Buscar produtos"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="Disponibilidade"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
          >
            <option value="all">Toda disponibilidade</option>
            <option value="ready">Pronta entrega</option>
            <option value="order">Sob encomenda</option>
            <option value="unavailable">Indisponível</option>
          </select>
          <select
            aria-label="Ordenar produtos"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="featured">Destaques primeiro</option>
            <option value="low">Menor preço</option>
            <option value="high">Maior preço</option>
            <option value="name">Nome: A–Z</option>
          </select>
        </div>
        <div className="category-tabs" role="group" aria-label="Categorias">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={category === c ? "selected" : ""}
            >
              {c}
            </button>
          ))}
        </div>
        {rows.length ? (
          <div className="product-grid">
            {rows.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="catalog-empty">
            <Icon name="box" size={38} />
            <h2>
              {source.length
                ? "Não encontramos essa peça."
                : portfolio
                  ? "Sua ideia pode ser o próximo projeto."
                  : "Novas criações estão a caminho."}
            </h2>
            <p>
              {source.length
                ? "Experimente outro nome ou ajuste os filtros."
                : "Em breve, você poderá conferir nossas criações aqui."}
            </p>
            {source.length ? (
              <button
                className="button secondary"
                onClick={() => {
                  setSearch("");
                  setCategory("Todas");
                  setAvailability("all");
                }}
              >
                Limpar filtros
              </button>
            ) : (
              <Contacts settings={settings} styleName="secondary">
                Conversar com a Brelu
              </Contacts>
            )}
          </div>
        )}
      </section>
      <section className="custom-banner wrap">
        <div>
          <span className="eyebrow">ESPAÇO PARA A SUA IMAGINAÇÃO</span>
          <h2>
            Uma peça com
            <br />a sua história.
          </h2>
          <p>
            Tem uma ideia especial? Conte para a gente o que você imagina. Vamos
            conversar sobre as possibilidades.
          </p>
          <Contacts settings={settings} styleName="cream">
            Pedir um personalizado
          </Contacts>
        </div>
        <div className="custom-art" aria-hidden="true">
          <Icon name="spark" size={130} />
          <span>
            ideia + arte
            <br />+ carinho
          </span>
        </div>
      </section>
      <section className="wrap faq-section">
        <div>
          <span className="eyebrow">ANTES DE ENCOMENDAR</span>
          <h2>
            Da escolha
            <br />
            até a sua casa.
          </h2>
        </div>
        <div className="faq-items">
          <details>
            <summary>Como faço meu pedido?</summary>
            <p>
              {settings.instagram || settings.whatsapp ? (
                <>
                  Escolha a peça e o acabamento, abra a encomenda e confira a
                  mensagem.{" "}
                  {settings.instagram &&
                    "No Instagram, cole o texto no Direct e envie. "}
                  {settings.whatsapp && "No WhatsApp, revise o texto e envie. "}
                  A confirmação de preço, prazo e frete é feita na conversa.
                </>
              ) : (
                "As encomendas estão pausadas no momento."
              )}
            </p>
          </details>
          <details>
            <summary>Qual é o prazo de produção?</summary>
            <p>
              O prazo aparece em cada peça sob encomenda e é confirmado no
              atendimento. Itens de pronta entrega não precisam passar pela
              produção.
            </p>
          </details>
          <details>
            <summary>Como funciona a entrega?</summary>
            <p>{settings.shipping}</p>
          </details>
          <details>
            <summary>A pintura pode variar?</summary>
            <p>
              A pintura é artesanal. Podem existir pequenas diferenças de cor e
              acabamento entre as peças e as fotos. Confira os detalhes da opção
              escolhida no atendimento.
            </p>
          </details>
        </div>
      </section>
    </main>
  );
}
