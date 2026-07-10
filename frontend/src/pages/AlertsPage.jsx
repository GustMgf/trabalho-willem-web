import { useCallback, useEffect, useMemo, useState } from "react";

import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import api from "../services/api";
import { getApiErrorMessage } from "../services/apiError";
import { formatCount, formatDateTime } from "../utils/formatters";

const ALERT_LIMIT = 100;

function formatAlertType(value) {
  if (value === "offline") {
    return "Indisponibilidade";
  }

  if (value === "recovery") {
    return "Recuperação";
  }

  return "—";
}

function formatDeliveryStatus(value) {
  if (value === "sent") {
    return "Enviado";
  }

  if (value === "failed") {
    return "Falhou";
  }

  return value || "—";
}

function AlertTypeBadge({ type }) {
  const isRecovery = type === "recovery";
  const className = isRecovery ? "alert-type-recovery" : "alert-type-offline";

  return (
    <span className={`alert-badge ${className}`}>
      <i
        className={`bi ${isRecovery ? "bi-check-circle-fill" : "bi-exclamation-triangle-fill"}`}
        aria-hidden="true"
      ></i>
      {formatAlertType(type)}
    </span>
  );
}

function DeliveryBadge({ status }) {
  const isFailed = status === "failed";
  const className = isFailed ? "delivery-failed" : "delivery-sent";

  return (
    <span className={`alert-badge ${className}`}>
      <i
        className={`bi ${isFailed ? "bi-x-circle-fill" : "bi-send-check-fill"}`}
        aria-hidden="true"
      ></i>
      {formatDeliveryStatus(status)}
    </span>
  );
}

function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [deliveryFilter, setDeliveryFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const hasActiveFilters = Boolean(searchTerm.trim() || typeFilter || deliveryFilter);

  const loadAlerts = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await api.get(`/alerts?limit=${ALERT_LIMIT}`);
      setAlerts(response.data.data || []);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          "Não foi possível carregar os alertas. Tente novamente em instantes.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const filteredAlerts = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return alerts.filter((alert) => {
      const matchesSearch =
        !normalizedSearch ||
        [alert.monitor_name, alert.monitor_url, alert.recipient_email]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(normalizedSearch));

      const matchesType = !typeFilter || alert.alert_type === typeFilter;
      const matchesDelivery =
        !deliveryFilter || alert.delivery_status === deliveryFilter;

      return matchesSearch && matchesType && matchesDelivery;
    });
  }, [alerts, deliveryFilter, searchTerm, typeFilter]);

  const summary = useMemo(() => {
    return {
      total: alerts.length,
      offline: alerts.filter((alert) => alert.alert_type === "offline").length,
      recovery: alerts.filter((alert) => alert.alert_type === "recovery").length,
      failed: alerts.filter((alert) => alert.delivery_status === "failed").length,
    };
  }, [alerts]);

  function clearFilters() {
    setSearchTerm("");
    setTypeFilter("");
    setDeliveryFilter("");
  }

  if (isLoading && alerts.length === 0) {
    return <LoadingState message="Carregando alertas enviados..." />;
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} onRetry={loadAlerts} />;
  }

  return (
    <div className="alerts-page">
      <section className="page-toolbar panel">
        <div>
          <h2>Alertas enviados</h2>
          <p>
            E-mails enviados quando um site ficou indisponível ou voltou ao ar.
          </p>
        </div>

        <div className="toolbar-actions alerts-toolbar-actions">
          <div className="search-box">
            <i className="bi bi-search" aria-hidden="true"></i>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Buscar por monitor, URL ou e-mail"
            />
          </div>

          <select
            className="form-select app-input app-select"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            aria-label="Filtrar por tipo de alerta"
          >
            <option value="">Todos os tipos</option>
            <option value="offline">Indisponibilidade</option>
            <option value="recovery">Recuperação</option>
          </select>

          <select
            className="form-select app-input app-select"
            value={deliveryFilter}
            onChange={(event) => setDeliveryFilter(event.target.value)}
            aria-label="Filtrar por status de envio"
          >
            <option value="">Todas as entregas</option>
            <option value="sent">Enviado</option>
            <option value="failed">Falhou</option>
          </select>

          <button
            type="button"
            className="btn btn-outline-light btn-details"
            onClick={clearFilters}
            disabled={!hasActiveFilters}
          >
            <i className="bi bi-eraser" aria-hidden="true"></i>
            Limpar filtros
          </button>

          <button
            type="button"
            className="btn btn-primary action-button"
            onClick={loadAlerts}
            disabled={isLoading}
          >
            <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
            Atualizar
          </button>
        </div>
      </section>

      <section className="stats-grid" aria-label="Resumo dos alertas">
        <article className="metric-card">
          <div className="metric-topline">
            <span className="metric-label">Total de alertas</span>
            <i className="bi bi-bell" aria-hidden="true"></i>
          </div>
          <strong>{summary.total}</strong>
          <small>Envios registrados</small>
        </article>
        <article className="metric-card offline">
          <div className="metric-topline">
            <span className="metric-label">Indisponibilidade</span>
            <i className="bi bi-exclamation-triangle" aria-hidden="true"></i>
          </div>
          <strong>{summary.offline}</strong>
          <small>Alertas de queda enviados</small>
        </article>
        <article className="metric-card online">
          <div className="metric-topline">
            <span className="metric-label">Recuperação</span>
            <i className="bi bi-check-circle" aria-hidden="true"></i>
          </div>
          <strong>{summary.recovery}</strong>
          <small>Alertas de retorno ao ar</small>
        </article>
        <article className="metric-card offline">
          <div className="metric-topline">
            <span className="metric-label">Falhas de envio</span>
            <i className="bi bi-send-x" aria-hidden="true"></i>
          </div>
          <strong>{summary.failed}</strong>
          <small>E-mails que não foram enviados</small>
        </article>
      </section>

      <section className="panel alerts-panel-full">
        <div className="panel-header">
          <div>
            <h2>Histórico de alertas</h2>
            <p>
              {isLoading
                ? "Atualizando registros..."
                : `${formatCount(filteredAlerts.length, "alerta encontrado", "alertas encontrados")}.`}
            </p>
          </div>
        </div>

        {filteredAlerts.length === 0 ? (
          <div className="empty-action-state">
            <i className="bi bi-envelope" aria-hidden="true"></i>
            <h3>
              {hasActiveFilters
                ? "Nenhum alerta encontrado para os filtros selecionados."
                : "Nenhum alerta foi enviado ainda."}
            </h3>
            <p>
              {hasActiveFilters
                ? "Ajuste os filtros para consultar outros alertas enviados."
                : "Os alertas aparecerão aqui quando houver mudança de status."}
            </p>
          </div>
        ) : (
          <>
            <div className="table-responsive alerts-table-wrap">
              <table className="table dashboard-table align-middle">
                <thead>
                  <tr>
                    <th>Data e hora</th>
                    <th>Monitor</th>
                    <th>Tipo</th>
                    <th>Destinatário</th>
                    <th>Status de envio</th>
                    <th>URL do monitor</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAlerts.map((alert) => (
                    <tr key={alert.id}>
                      <td>{formatDateTime(alert.sent_at)}</td>
                      <td>
                        <div className="site-name">
                          {alert.monitor_name || `Monitor #${alert.monitor_id}`}
                        </div>
                      </td>
                      <td>
                        <AlertTypeBadge type={alert.alert_type} />
                      </td>
                      <td className="url-cell recipient-email-cell">
                        {alert.recipient_email || "—"}
                      </td>
                      <td>
                        <DeliveryBadge status={alert.delivery_status} />
                      </td>
                      <td className="url-cell">{alert.monitor_url || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="alerts-card-list">
              {filteredAlerts.map((alert) => (
                <article className="monitor-mobile-card" key={alert.id}>
                  <div className="d-flex justify-content-between gap-3">
                    <div>
                      <h3>{alert.monitor_name || `Monitor #${alert.monitor_id}`}</h3>
                      <p>{alert.monitor_url || "—"}</p>
                    </div>
                    <AlertTypeBadge type={alert.alert_type} />
                  </div>

                  <dl>
                    <div>
                      <dt>Destinatário</dt>
                      <dd>{alert.recipient_email || "—"}</dd>
                    </div>
                    <div>
                      <dt>Status de envio</dt>
                      <dd>
                        <DeliveryBadge status={alert.delivery_status} />
                      </dd>
                    </div>
                    <div>
                      <dt>Data e hora</dt>
                      <dd>{formatDateTime(alert.sent_at)}</dd>
                    </div>
                    <div>
                      <dt>Tipo</dt>
                      <dd>{formatAlertType(alert.alert_type)}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default AlertsPage;
