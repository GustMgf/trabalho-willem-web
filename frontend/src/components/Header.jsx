function Header({
  title,
  apiConnected,
  isRefreshing,
  showRefresh,
  onMenuClick,
  onRefresh,
  onLogout,
  user,
}) {
  const statusLabel = isRefreshing
    ? "Atualizando..."
    : apiConnected === null
      ? "Verificando conexão"
      : apiConnected
        ? "Sistema disponível"
        : "Sistema indisponível";

  const connectionClass =
    apiConnected === null ? "pending" : apiConnected ? "connected" : "disconnected";

  return (
    <header className="app-header">
      <div className="d-flex align-items-center gap-3">
        <button
          type="button"
          className="btn btn-icon d-lg-none"
          onClick={onMenuClick}
          aria-label="Abrir menu"
        >
          <i className="bi bi-list" aria-hidden="true"></i>
        </button>
        <div>
          <span className="page-kicker">MonitorFlow</span>
          <h1>{title}</h1>
        </div>
      </div>

      <div className="header-actions">
        {user && <span className="user-chip">{user.name}</span>}

        <span
          className={`api-status ${connectionClass} ${
            isRefreshing ? "updating" : ""
          }`}
        >
          <span className="status-dot" aria-hidden="true"></span>
          {statusLabel}
        </span>

        {showRefresh && (
          <button
            type="button"
            className="btn btn-primary action-button"
            onClick={onRefresh}
            disabled={isRefreshing}
          >
            <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
            Atualizar dados
          </button>
        )}

        <button type="button" className="btn btn-outline-light btn-details" onClick={onLogout}>
          <i className="bi bi-box-arrow-right" aria-hidden="true"></i>
          Sair
        </button>
      </div>
    </header>
  );
}

export default Header;
