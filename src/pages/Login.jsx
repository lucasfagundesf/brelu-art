import React, { useState } from "react";
import Brand from "../components/Brand.jsx";
import Icon from "../components/Icons.jsx";
import { supabase, configured, demoMode } from "../services/client.js";
export default function Login({ onDemo }) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
    } catch {
      setError(
        "Não foi possível entrar. Confira seu e-mail e senha e tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <div className="login-art">
        <img src={import.meta.env.BASE_URL + "brelu-art.png"} alt="Brelu Art" />
        <p>
          O lugar onde as
          <br />
          ideias ganham forma.
        </p>
      </div>
      <section className="login-form">
        <Brand compact />
        <span className="eyebrow">
          <Icon name="lock" size={16} /> ÁREA DO ATELIÊ
        </span>
        <h1>
          Bom te ver
          <br />
          por aqui.
        </h1>
        {demoMode ? (
          <>
            <p>
              Teste a calculadora, edite a vitrine e explore os backups com
              dados de exemplo.
            </p>
            <button className="button primary" onClick={onDemo}>
              Entrar na demonstração
            </button>
            <small>Não use informações pessoais neste modo.</small>
          </>
        ) : !configured ? (
          <div className="setup-notice">
            <h2>Conecte seu ateliê</h2>
            <p>
              O painel aguarda a configuração do Supabase. O guia que acompanha
              o projeto explica como ativar o banco, criar o administrador e
              preencher as duas variáveis de conexão.
            </p>
            <p>
              Para testar antes, execute <code>npm run dev:demo</code> no
              computador.
            </p>
          </div>
        ) : (
          <form onSubmit={submit}>
            <p>Entre com a conta autorizada para administrar a Brelu.</p>
            <label>
              E-mail
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              Senha
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="button primary" disabled={busy}>
              {busy ? "Entrando…" : "Entrar no ateliê"}
            </button>
            <small>O acesso é exclusivo dos administradores cadastrados.</small>
          </form>
        )}
        <a className="text-link" href="#/">
          Voltar para a vitrine
        </a>
      </section>
    </main>
  );
}
