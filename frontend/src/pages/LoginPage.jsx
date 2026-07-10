import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";

import { useAuth } from "../hooks/useAuth";
import api from "../services/api";

function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const response = await api.post("/auth/login", {
        email: formData.email.trim(),
        password: formData.password,
      });

      login(response.data.token, response.data.user);
      navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Não foi possível entrar.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="auth-brand" to="/">
          <span className="home-brand-mark">
            <i className="bi bi-pulse" aria-hidden="true"></i>
          </span>
          <span>MonitorFlow</span>
        </Link>

        <div>
          <span className="home-kicker">Acesso</span>
          <h1>Entrar no painel</h1>
          <p>Acesse seus monitores, destinatários, histórico e alertas.</p>
        </div>

        {errorMessage && (
          <div className="form-error">
            <i className="bi bi-exclamation-triangle" aria-hidden="true"></i>
            {errorMessage}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="form-label" htmlFor="login-email">
            E-mail
          </label>
          <input
            id="login-email"
            className="form-control app-input"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />

          <label className="form-label" htmlFor="login-password">
            Senha
          </label>
          <input
            id="login-password"
            className="form-control app-input"
            name="password"
            type="password"
            value={formData.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
          />

          <button className="btn btn-primary action-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="auth-footer-text">
          Ainda não tem conta? <Link to="/cadastro">Criar conta</Link>
        </p>
      </section>
    </main>
  );
}

export default LoginPage;
