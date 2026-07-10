import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import StatusBadge from "../components/StatusBadge";
import api from "../services/api";
import { formatDateTime, formatHttpCode, formatResponseTime } from "../utils/formatters";

function getExpirationBucket(value) {
  if (!value) {
    return "empty";
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expirationDate = new Date(`${value.slice(0, 10)}T00:00:00`);
  const daysUntilExpiration = Math.ceil((expirationDate - today) / 86400000);

  if (daysUntilExpiration < 0) {
    return "expired";
  }

  if (daysUntilExpiration <= 30) {
    return "warning";
  }

  return "ok";
}

function formatAlertType(value) {
  if (value === "offline") {
    return "Indisponibilidade";
  }

  if (value === "recovery") {
    return "Recuperação";
  }

  return value || "Alerta";
}

function DashboardPage({ refreshKey, onApiStatusChange, onLoadingChange }) {
  const [monitors, setMonitors] = useState([]);
  const [events, setEvents] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");
    onLoadingChange(true);

    try {
      const [monitorsResponse, eventsResponse, alertsResponse] = await Promise.all([
        api.get("/monitors"),
        api.get("/events?limit=50"),
        api.get("/alerts?limit=10"),
      ]);

      setMonitors(monitorsResponse.data.data || []);
      setEvents(eventsResponse.data.data || []);
      setAlerts(alertsResponse.data.data || []);
      onApiStatusChange(true);
    } catch {
      setErrorMessage("Não foi possível conectar ao MonitorFlow. Tente novamente em instantes.");
      onApiStatusChange(false);
    } finally {
      setIsLoading(false);
      onLoadingChange(false);
    }
  }, [onApiStatusChange, onLoadingChange]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData, refreshKey]);

  const summary = useMemo(() => {
    const responseTimes = monitors
      .map((monitor) => monitor.last_response_time_ms)
      .filter((value) => Number.isFinite(value));
    const averageResponseTime =
      responseTimes.length > 0
        ? Math.round(
            responseTimes.reduce((total, value) => total + value, 0) /
              responseTimes.length,
          )
        : null;

    return {
      total: monitors.length,
      online: monitors.filter((monitor) => monitor.current_status === "online")
        .length,
      offline: monitors.filter((monitor) => monitor.current_status === "offline")
        .length,
      averageResponseTime,
      expiredSsl: monitors.filter(
        (monitor) => getExpirationBucket(monitor.ssl_expires_at) === "expired",
      ).length,
      warningSsl: monitors.filter(
        (monitor) => getExpirationBucket(monitor.ssl_expires_at) === "warning",
      ).length,
      expiredDomains: monitors.filter(
        (monitor) => getExpirationBucket(monitor.domain_expires_at) === "expired",
      ).length,
      warningDomains: monitors.filter(
        (monitor) => getExpirationBucket(monitor.domain_expires_at) === "warning",
      ).length,
    };
  }, [monitors]);

  if (isLoading && monitors.length === 0) {
    return <LoadingState message="Carregando painel de observabilidade..." />;
  }

  return (
    <div className="dashboard-page">
      {errorMessage && (
        <ErrorState message={errorMessage} onRetry={loadDashboardData} />
      )}

      {!errorMessage && (
        <>
          <section className="stats-grid" aria-label="Situação atual dos monitores">
            <article className="metric-card">
              <div className="metric-topline">
                <span className="metric-label">Total de monitores</span>
                <i className="bi bi-display" aria-hidden="true"></i>
              </div>
              <strong>{summary.total}</strong>
              <small>Sites cadastrados</small>
            </article>
            <article className="metric-card online">
              <div className="metric-topline">
                <span className="metric-label">Online</span>
                <i className="bi bi-check-circle" aria-hidden="true"></i>
              </div>
              <strong>{summary.online}</strong>
              <small>Respondendo normalmente</small>
            </article>
            <article className="metric-card offline">
              <div className="metric-topline">
                <span className="metric-label">Offline</span>
                <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
              </div>
              <strong>{summary.offline}</strong>
              <small>Indisponíveis no momento</small>
            </article>
            <article className="metric-card">
              <div className="metric-topline">
                <span className="metric-label">Tempo médio</span>
                <i className="bi bi-speedometer" aria-hidden="true"></i>
              </div>
              <strong>
                {summary.averageResponseTime !== null
                  ? `${summary.averageResponseTime} ms`
                  : "Sem dados"}
              </strong>
              <small>Entre os monitores com medição</small>
            </article>
          </section>

          <section className="panel expiration-summary" aria-labelledby="expiration-title">
            <div className="expiration-summary-heading">
              <i className="bi bi-calendar2-check" aria-hidden="true"></i>
              <div>
                <h2 id="expiration-title">Vencimentos informados</h2>
                <p>Certificados e domínios que já venceram ou vencem nos próximos 30 dias.</p>
              </div>
            </div>
            <div className="expiration-summary-items">
              <div>
                <span>SSL vencido</span>
                <strong>{summary.expiredSsl}</strong>
              </div>
              <div>
                <span>SSL em até 30 dias</span>
                <strong>{summary.warningSsl}</strong>
              </div>
              <div>
                <span>Domínio vencido</span>
                <strong>{summary.expiredDomains}</strong>
              </div>
              <div>
                <span>Domínio em até 30 dias</span>
                <strong>{summary.warningDomains}</strong>
              </div>
            </div>
          </section>

          <section className="dashboard-grid dashboard-grid-main">
            <div className="panel monitors-panel">
              <div className="panel-header">
                <div>
                  <h2>Sites Monitorados</h2>
                  <p>Situação mais recente de cada monitor.</p>
                </div>
              </div>

              <div className="table-responsive">
                <table className="table dashboard-table align-middle">
                  <thead>
                    <tr>
                      <th>Nome do site</th>
                      <th>Status</th>
                      <th>Latência</th>
                      <th>Código HTTP</th>
                      <th>Última verificação</th>
                      <th>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monitors.slice(0, 8).map((monitor) => (
                      <tr key={monitor.id}>
                        <td>
                          <div className="site-name">{monitor.name}</div>
                          <div className="url-cell">{monitor.url}</div>
                        </td>
                        <td>
                          <StatusBadge status={monitor.current_status} />
                        </td>
                        <td>{formatResponseTime(monitor.last_response_time_ms, "Sem medição")}</td>
                        <td>{formatHttpCode(monitor.last_status_code, "Sem código")}</td>
                        <td>{formatDateTime(monitor.last_checked_at, "Sem verificação")}</td>
                        <td>
                          <Link className="btn btn-outline-light btn-details" to="/monitores">
                            Gerenciar
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {monitors.length === 0 && (
                <div className="empty-state">Nenhum monitor cadastrado ainda.</div>
              )}
            </div>
          </section>

          <section className="dashboard-grid dashboard-grid-secondary">
            <div className="panel events-panel">
              <div className="panel-header">
                <div>
                  <h2>Eventos Recentes</h2>
                  <p>Histórico recente de verificações.</p>
                </div>
              </div>

              <div className="event-list">
                {events.slice(0, 8).map((event) => (
                  <article className="event-item" key={event.id}>
                    <div>
                      <div className="event-title">
                        {event.monitor_name || `Monitor #${event.monitor_id}`}
                      </div>
                      <div className="event-meta">
                        {formatDateTime(event.checked_at)} ·{" "}
                        {formatResponseTime(event.response_time_ms, "Sem medição")}
                        {event.error_message ? ` · ${event.error_message}` : ""}
                      </div>
                    </div>
                    <StatusBadge status={event.status} />
                  </article>
                ))}
              </div>

              {events.length === 0 && (
                <div className="empty-state">Nenhum evento registrado ainda.</div>
              )}
            </div>

            <div className="panel alerts-panel">
              <div className="panel-header">
                <div>
                  <h2>Últimos Alertas</h2>
                  <p>E-mails registrados em mudanças de status.</p>
                </div>
              </div>

              <div className="event-list">
                {alerts.map((alert) => (
                  <article className="event-item" key={alert.id}>
                    <div>
                      <div className="event-title">
                        {formatAlertType(alert.alert_type)} ·{" "}
                        {alert.monitor_name || `Monitor #${alert.monitor_id}`}
                      </div>
                      <div className="event-meta">
                        {alert.recipient_email} · {formatDateTime(alert.sent_at)}
                      </div>
                    </div>
                    <span className="alert-type-pill">{alert.delivery_status}</span>
                  </article>
                ))}
              </div>

              {alerts.length === 0 && (
                <div className="empty-state">Nenhum alerta enviado ainda.</div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default DashboardPage;
