import { useCallback, useEffect, useMemo, useState } from "react";

import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import StatusBadge from "../components/StatusBadge";
import api from "../services/api";
import { getApiErrorMessage } from "../services/apiError";
import {
  formatCount,
  formatDateTime,
  formatHttpCode,
  formatResponseTime,
} from "../utils/formatters";

const EVENT_LIMIT = 100;

function buildEventsUrl(monitorId, status) {
  const params = new URLSearchParams({
    limit: String(EVENT_LIMIT),
  });

  if (monitorId) {
    params.set("monitorId", monitorId);
  }

  if (status) {
    params.set("status", status);
  }

  return `/events?${params.toString()}`;
}

function HistoryPage() {
  const [monitors, setMonitors] = useState([]);
  const [events, setEvents] = useState([]);
  const [monitorFilter, setMonitorFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const hasActiveFilters = Boolean(monitorFilter || statusFilter);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const [monitorsResponse, eventsResponse] = await Promise.all([
        api.get("/monitors"),
        api.get(buildEventsUrl(monitorFilter, statusFilter)),
      ]);

      setMonitors(monitorsResponse.data.data || []);
      setEvents(eventsResponse.data.data || []);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          "Não foi possível carregar o histórico. Tente novamente em instantes.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [monitorFilter, statusFilter]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const summary = useMemo(() => {
    const responseTimes = events
      .map((event) => event.response_time_ms)
      .filter((value) => Number.isFinite(value));

    const averageResponseTime =
      responseTimes.length > 0
        ? Math.round(
            responseTimes.reduce((total, value) => total + value, 0) /
              responseTimes.length,
          )
        : null;

    return {
      total: events.length,
      online: events.filter((event) => event.status === "online").length,
      offline: events.filter((event) => event.status === "offline").length,
      averageResponseTime,
    };
  }, [events]);

  function clearFilters() {
    setMonitorFilter("");
    setStatusFilter("");
  }

  if (isLoading && events.length === 0 && monitors.length === 0) {
    return <LoadingState message="Carregando histórico de verificações..." />;
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} onRetry={loadHistory} />;
  }

  return (
    <div className="history-page">
      <section className="page-toolbar panel">
        <div>
          <h2>Histórico de verificações</h2>
          <p>Resultados registrados nas execuções mais recentes.</p>
        </div>

        <div className="toolbar-actions history-toolbar-actions">
          <select
            className="form-select app-input app-select"
            value={monitorFilter}
            onChange={(event) => setMonitorFilter(event.target.value)}
            aria-label="Filtrar por monitor"
          >
            <option value="">Todos os monitores</option>
            {monitors.map((monitor) => (
              <option key={monitor.id} value={monitor.id}>
                {monitor.name}
              </option>
            ))}
          </select>

          <select
            className="form-select app-input app-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filtrar por status"
          >
            <option value="">Todos</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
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
            onClick={loadHistory}
            disabled={isLoading}
          >
            <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
            Atualizar histórico
          </button>
        </div>
      </section>

      <section className="stats-grid" aria-label="Resumo do histórico">
        <article className="metric-card">
          <div className="metric-topline">
            <span className="metric-label">Total de eventos</span>
            <i className="bi bi-clock-history" aria-hidden="true"></i>
          </div>
          <strong>{summary.total}</strong>
          <small>Verificações exibidas</small>
        </article>
        <article className="metric-card online">
          <div className="metric-topline">
            <span className="metric-label">Eventos online</span>
            <i className="bi bi-check-circle" aria-hidden="true"></i>
          </div>
          <strong>{summary.online}</strong>
          <small>Verificações com sucesso</small>
        </article>
        <article className="metric-card offline">
          <div className="metric-topline">
            <span className="metric-label">Eventos offline</span>
            <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
          </div>
          <strong>{summary.offline}</strong>
          <small>Verificações com falha</small>
        </article>
        <article className="metric-card">
          <div className="metric-topline">
            <span className="metric-label">Latência média</span>
            <i className="bi bi-speedometer" aria-hidden="true"></i>
          </div>
          <strong>
            {summary.averageResponseTime !== null
              ? `${summary.averageResponseTime} ms`
              : "—"}
          </strong>
          <small>Eventos com tempo de resposta</small>
        </article>
      </section>

      <section className="panel history-panel">
        <div className="panel-header">
          <div>
            <h2>Eventos de verificação</h2>
            <p>
              {isLoading
                ? "Atualizando registros..."
                : `${formatCount(events.length, "evento encontrado", "eventos encontrados")}.`}
            </p>
          </div>
        </div>

        {events.length === 0 ? (
          <div className="empty-action-state">
            <i className="bi bi-inbox" aria-hidden="true"></i>
            <h3>
              {hasActiveFilters
                ? "Nenhum evento encontrado para os filtros selecionados."
                : "Nenhuma verificação encontrada."}
            </h3>
            <p>
              {hasActiveFilters
                ? "Ajuste os filtros para consultar outros registros."
                : "As verificações aparecerão aqui assim que forem registradas."}
            </p>
          </div>
        ) : (
          <>
            <div className="table-responsive history-table-wrap">
              <table className="table dashboard-table align-middle">
                <thead>
                  <tr>
                    <th>Data e hora</th>
                    <th>Monitor</th>
                    <th>Status</th>
                    <th>Código HTTP</th>
                    <th>Tempo de resposta</th>
                    <th>Mensagem de erro</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => (
                    <tr key={event.id}>
                      <td>{formatDateTime(event.checked_at)}</td>
                      <td>
                        <div className="site-name">
                          {event.monitor_name || `Monitor #${event.monitor_id}`}
                        </div>
                        <div className="url-cell">{event.monitor_url || "—"}</div>
                      </td>
                      <td>
                        <StatusBadge status={event.status} />
                      </td>
                      <td>{formatHttpCode(event.status_code)}</td>
                      <td>{formatResponseTime(event.response_time_ms)}</td>
                      <td className="history-error-text">
                        {event.error_message || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="history-card-list">
              {events.map((event) => (
                <article className="monitor-mobile-card" key={event.id}>
                  <div className="d-flex justify-content-between gap-3">
                    <div>
                      <h3>{event.monitor_name || `Monitor #${event.monitor_id}`}</h3>
                      <p>{event.monitor_url || "—"}</p>
                    </div>
                    <StatusBadge status={event.status} />
                  </div>
                  <dl>
                    <div>
                      <dt>Data e hora</dt>
                      <dd>{formatDateTime(event.checked_at)}</dd>
                    </div>
                    <div>
                      <dt>Código HTTP</dt>
                      <dd>{formatHttpCode(event.status_code)}</dd>
                    </div>
                    <div>
                      <dt>Latência</dt>
                      <dd>{formatResponseTime(event.response_time_ms)}</dd>
                    </div>
                    <div>
                      <dt>Erro</dt>
                      <dd className="history-error-text">
                        {event.error_message || "—"}
                      </dd>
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

export default HistoryPage;
