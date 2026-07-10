import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <section className="placeholder-page">
      <i className="bi bi-compass" aria-hidden="true"></i>
      <h2>Página não encontrada</h2>
      <p>A rota acessada não existe no MonitorFlow.</p>
      <Link className="btn btn-primary action-button" to="/dashboard">
        Voltar ao Dashboard
      </Link>
    </section>
  );
}

export default NotFoundPage;
