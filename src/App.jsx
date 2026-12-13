import React, { useEffect, useState, lazy, Suspense } from "react";
import StoreLayout from "./components/StoreLayout.jsx";
import Storefront from "./pages/Storefront.jsx";
import ProductPage from "./pages/ProductPage.jsx";
import { loadPublic } from "./services/repository.js";
import { demoMode } from "./services/client.js";
import { defaultSettings } from "./domain/catalog.js";
const Admin = lazy(() => import("./pages/Admin.jsx"));
function readRoute() {
  return location.hash.slice(1) || "/";
}
export default function App() {
  const [route, setRoute] = useState(readRoute),
    [data, setData] = useState({ products: [], settings: defaultSettings }),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [message, notify] = useState(""),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    const onHash = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    loadPublic()
      .then((d) => {
        if (!ignore) setData(d);
      })
      .catch(() => {
        if (!ignore)
          setError(
            "Não foi possível carregar a vitrine. Tente novamente em instantes.",
          );
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [route, revision]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => notify(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);
  const admin = route.startsWith("/admin");
  let product;
  try {
    product = data.products.find(
      (p) => p.id === decodeURIComponent(route.slice("/peca/".length)),
    );
  } catch {}
  useEffect(() => {
    document.title = admin
      ? "Ateliê · Brelu Art"
      : route.startsWith("/peca/") && product
        ? product.name + " · Brelu Art"
        : "Brelu Art · Peças com personalidade";
  }, [route, product, admin]);
  return (
    <>
      {demoMode && (
        <div className="demo-banner">
          <strong>Modo demonstração</strong> · Preços e prazos ilustrativos.
          Alterações ficam só neste navegador.{" "}
          <a href={admin ? "#/" : "#/admin"}>
            {admin ? "Ver vitrine" : "Testar painel"}
          </a>
        </div>
      )}
      {admin ? (
        <Suspense
          fallback={
            <div className="loading-state" role="status">
              Abrindo o ateliê…
            </div>
          }
        >
          <Admin notify={notify} onChange={() => setRevision((r) => r + 1)} />
        </Suspense>
      ) : (
        <StoreLayout settings={loading || error ? {} : data.settings}>
          {loading ? (
            <div className="loading-state" role="status">
              Preparando a vitrine…
            </div>
          ) : error ? (
            <div className="loading-state" role="alert">
              <p>{error}</p>
              <button
                className="button primary"
                onClick={() => setRevision((r) => r + 1)}
              >
                Tentar novamente
              </button>
            </div>
          ) : route.startsWith("/peca/") ? (
            <ProductPage
              key={route}
              product={product}
              settings={data.settings}
              notify={notify}
            />
          ) : ["/", "/catalogo", "/portfolio", "/sobre"].includes(route) ? (
            <Storefront
              key={route}
              products={data.products}
              settings={data.settings}
              route={route}
            />
          ) : (
            <div className="loading-state">
              <h1>Página não encontrada</h1>
              <a href="#/">Voltar ao início</a>
            </div>
          )}
        </StoreLayout>
      )}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </>
  );
}
