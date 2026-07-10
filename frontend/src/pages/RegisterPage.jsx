import { Link, Navigate, useNavigate } from "react-router-dom";
import { useState } from "react";

import { useAuth } from "../hooks/useAuth";
import api from "../services/api";

function RegisterPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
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

    if (formData.password.length < 6) {
      setErrorMessage("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await api.post("/auth/register", {
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      login(response.data.token, response.data.user);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Não foi possível criar a conta.");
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
          <span className="home-kicker">Cadastro</span>
          <h1>Criar conta</h1>
          <p>Comece com um painel zerado e dados separados por conta.</p>
        </div>

        {errorMessage && (
          <div className="form-error">
            <i className="bi bi-exclamation-triangle" aria-hidden="true"></i>
            {errorMessage}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="form-label" htmlFor="register-name">
            Nome
          </label>
          <input
            id="register-name"
            className="form-control app-input"
            name="name"
            value={formData.name}
            onChange={handleChange}
            autoComplete="name"
            required
          />

          <label className="form-label" htmlFor="register-email">
            E-mail
          </label>
          <input
            id="register-email"
            className="form-control app-input"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />

          <label className="form-label" htmlFor="register-password">
            Senha
          </label>
          <input
            id="register-password"
            className="form-control app-input"
            name="password"
            type="password"
            minLength="6"
            value={formData.password}
            onChange={handleChange}
            autoComplete="new-password"
            required
          />

          <button className="btn btn-primary action-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Criando..." : "Criar conta"}
          </button>
        </form>

        <p className="auth-footer-text">
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </section>
    </main>
  );
}

export default RegisterPage;
