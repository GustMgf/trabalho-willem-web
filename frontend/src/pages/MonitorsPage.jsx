import { useCallback, useEffect, useMemo, useState } from "react";

import DeleteConfirmModal from "../components/DeleteConfirmModal";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import MonitorFormModal from "../components/MonitorFormModal";
import StatusBadge from "../components/StatusBadge";
import ToastMessage from "../components/ToastMessage";
import api from "../services/api";
import { getApiErrorMessage } from "../services/apiError";
import {
  formatDateOnly,
  formatDateTime,
  formatCount,
  formatHttpCode,
  formatResponseTime,
} from "../utils/formatters";

function getExpirationState(value) {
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

function ExpirationBadge({ value }) {
  const state = getExpirationState(value);

  return (
    <span className={`expiration-badge ${state}`}>
      {formatDateOnly(value)}
    </span>
  );
}

function MonitorsPage() {
  const [monitors, setMonitors] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [selectedRecipientIds, setSelectedRecipientIds] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isRecipientsLoading, setIsRecipientsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [formMode, setFormMode] = useState("create");
  const [formMonitor, setFormMonitor] = useState(null);
  const [formError, setFormError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [checkingMonitorId, setCheckingMonitorId] = useState(null);
  const [deleteMonitor, setDeleteMonitor] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const loadMonitors = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await api.get("/monitors");
      setMonitors(response.data.data || []);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          "Não foi possível carregar os monitores. Tente novamente em instantes.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMonitors();
  }, [loadMonitors]);

  const filteredMonitors = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    if (!normalizedSearch) {
      return monitors;
    }

    return monitors.filter((monitor) => {
      return (
        monitor.name.toLowerCase().includes(normalizedSearch) ||
        monitor.url.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [monitors, searchTerm]);

  async function loadRecipientsForForm(monitorId) {
    setIsRecipientsLoading(true);
    setFormError("");

    try {
      const recipientsRequest = api.get("/recipients");
      const associatedRequest = monitorId
        ? api.get(`/monitors/${monitorId}/recipients`)
        : Promise.resolve({ data: { data: [] } });
      const [recipientsResponse, associatedResponse] = await Promise.all([
        recipientsRequest,
        associatedRequest,
      ]);

      setRecipients(recipientsResponse.data.data || []);
      setSelectedRecipientIds(
        (associatedResponse.data.data || []).map((recipient) => recipient.id),
      );
    } catch (error) {
      setRecipients([]);
      setSelectedRecipientIds([]);
      setFormError(
        getApiErrorMessage(
          error,
          "Não foi possível carregar os destinatários de alerta.",
        ),
      );
    } finally {
      setIsRecipientsLoading(false);
    }
  }

  function openCreateModal() {
    setFormMode("create");
    setFormMonitor(null);
    setSelectedRecipientIds([]);
    setFormError("");
    setIsFormOpen(true);
    loadRecipientsForForm(null);
  }

  function openEditModal(monitor) {
    setFormMode("edit");
    setFormMonitor(monitor);
    setSelectedRecipientIds([]);
    setFormError("");
    setIsFormOpen(true);
    loadRecipientsForForm(monitor.id);
  }

  function closeFormModal() {
    if (isSaving) {
      return;
    }

    setIsFormOpen(false);
    setFormMonitor(null);
    setFormError("");
  }

  async function saveMonitor(formData) {
    setIsSaving(true);
    setFormError("");

    const payload = {
      name: formData.name.trim(),
      url: formData.url.trim(),
      intervalMinutes: formData.intervalMinutes,
      isActive: formData.isActive,
      sslExpiresAt: formData.sslExpiresAt || null,
      domainExpiresAt: formData.domainExpiresAt || null,
    };

    try {
      const monitorResponse =
        formMode === "create"
          ? await api.post("/monitors", payload)
          : await api.put(`/monitors/${formMonitor.id}`, payload);
      const monitorId = monitorResponse.data.data.id;
      let associationFeedback = null;

      try {
        await api.put(`/monitors/${monitorId}/recipients`, {
          recipientIds: formData.recipientIds,
        });
      } catch (associationError) {
        associationFeedback = {
          type: "error",
          message:
            getApiErrorMessage(
              associationError,
              "Monitor salvo, mas não foi possível atualizar os destinatários.",
            ),
        };
      }

      setIsFormOpen(false);
      await loadMonitors();
      setFeedback(
        associationFeedback || {
          type: "success",
          message:
            formMode === "create"
              ? "Monitor criado com sucesso."
              : "Monitor atualizado com sucesso.",
        },
      );
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, "Não foi possível salvar o monitor."),
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function checkMonitorNow(monitor) {
    setCheckingMonitorId(monitor.id);
    setFeedback(null);

    try {
      await api.post(`/monitors/${monitor.id}/check`);
      await loadMonitors();
      setFeedback({
        type: "success",
        message: `Verificação de ${monitor.name} concluída.`,
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(error, "Não foi possível verificar o monitor."),
      });
    } finally {
      setCheckingMonitorId(null);
    }
  }

  async function confirmDeleteMonitor() {
    if (!deleteMonitor) {
      return;
    }

    setIsDeleting(true);
    setDeleteError("");

    try {
      await api.delete(`/monitors/${deleteMonitor.id}`);
      setDeleteMonitor(null);
      await loadMonitors();
      setFeedback({
        type: "success",
        message: "Monitor excluído com sucesso.",
      });
    } catch (error) {
      setDeleteError(
        getApiErrorMessage(error, "Não foi possível excluir o monitor."),
      );
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading && monitors.length === 0) {
    return <LoadingState message="Carregando monitores..." />;
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} onRetry={loadMonitors} />;
  }

  return (
    <div className="monitors-page">
      <ToastMessage
        message={feedback?.message}
        type={feedback?.type}
        onClose={() => setFeedback(null)}
      />

      <section className="page-toolbar panel">
        <div>
          <h2>Monitores</h2>
          <p>{formatCount(monitors.length, "site cadastrado", "sites cadastrados")}.</p>
        </div>

        <div className="toolbar-actions">
          <div className="search-box">
            <i className="bi bi-search" aria-hidden="true"></i>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Buscar por nome ou URL"
            />
          </div>
          <button type="button" className="btn btn-outline-light btn-details" onClick={loadMonitors}>
            <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
            Atualizar
          </button>
          <button type="button" className="btn btn-primary action-button" onClick={openCreateModal}>
            <i className="bi bi-plus-lg" aria-hidden="true"></i>
            Novo monitor
          </button>
        </div>
      </section>

      <section className="panel monitors-management-panel">
        <div className="panel-header">
          <div>
            <h2>Lista de monitores</h2>
            <p>{formatCount(filteredMonitors.length, "monitor exibido", "monitores exibidos")}.</p>
          </div>
        </div>

        {monitors.length === 0 ? (
          <div className="empty-action-state">
            <i className="bi bi-display" aria-hidden="true"></i>
            <h3>Nenhum monitor cadastrado ainda.</h3>
            <p>Crie o primeiro monitor para iniciar o acompanhamento.</p>
            <button type="button" className="btn btn-primary action-button" onClick={openCreateModal}>
              Novo monitor
            </button>
          </div>
        ) : (
          <>
            <div className="table-responsive monitors-table-wrap">
              <table className="table dashboard-table align-middle">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Status</th>
                    <th>HTTP</th>
                    <th>Resposta</th>
                    <th>Intervalo</th>
                    <th>SSL</th>
                    <th>Domínio</th>
                    <th>Última verificação</th>
                    <th>Situação</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMonitors.map((monitor) => (
                    <tr key={monitor.id}>
                      <td>
                        <div className="site-name">{monitor.name}</div>
                        <div className="url-cell">{monitor.url}</div>
                      </td>
                      <td>
                        <StatusBadge status={monitor.current_status} />
                      </td>
                      <td>{formatHttpCode(monitor.last_status_code, "Sem código")}</td>
                      <td>{formatResponseTime(monitor.last_response_time_ms, "Sem medição")}</td>
                      <td>{monitor.interval_minutes} min</td>
                      <td>
                        <ExpirationBadge value={monitor.ssl_expires_at} />
                      </td>
                      <td>
                        <ExpirationBadge value={monitor.domain_expires_at} />
                      </td>
                      <td>{formatDateTime(monitor.last_checked_at, "Sem verificação")}</td>
                      <td>
                        <span className={`state-pill ${monitor.is_active ? "active" : "inactive"}`}>
                          {monitor.is_active ? "Ativo" : "Inativo"}
                        </span>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-outline-light btn-icon-action"
                            onClick={() => checkMonitorNow(monitor)}
                            disabled={checkingMonitorId === monitor.id}
                            title="Verificar agora"
                          >
                            {checkingMonitorId === monitor.id ? (
                              <span className="spinner-border spinner-border-sm" aria-hidden="true"></span>
                            ) : (
                              <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
                            )}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-light btn-icon-action"
                            onClick={() => openEditModal(monitor)}
                            title="Editar"
                          >
                            <i className="bi bi-pencil" aria-hidden="true"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-icon-action"
                            onClick={() => {
                              setDeleteMonitor(monitor);
                              setDeleteError("");
                            }}
                            title="Excluir"
                          >
                            <i className="bi bi-trash" aria-hidden="true"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="monitor-card-list">
              {filteredMonitors.map((monitor) => (
                <article className="monitor-mobile-card" key={monitor.id}>
                  <div className="d-flex justify-content-between gap-3">
                    <div>
                      <h3>{monitor.name}</h3>
                      <p>{monitor.url}</p>
                    </div>
                    <StatusBadge status={monitor.current_status} />
                  </div>
                  <dl>
                    <div>
                      <dt>HTTP</dt>
                      <dd>{formatHttpCode(monitor.last_status_code, "Sem código")}</dd>
                    </div>
                    <div>
                      <dt>Resposta</dt>
                      <dd>{formatResponseTime(monitor.last_response_time_ms, "Sem medição")}</dd>
                    </div>
                    <div>
                      <dt>Intervalo</dt>
                      <dd>{monitor.interval_minutes} min</dd>
                    </div>
                    <div>
                      <dt>SSL</dt>
                      <dd>
                        <ExpirationBadge value={monitor.ssl_expires_at} />
                      </dd>
                    </div>
                    <div>
                      <dt>Domínio</dt>
                      <dd>
                        <ExpirationBadge value={monitor.domain_expires_at} />
                      </dd>
                    </div>
                    <div>
                      <dt>Situação</dt>
                      <dd>{monitor.is_active ? "Ativo" : "Inativo"}</dd>
                    </div>
                  </dl>
                  <div className="mobile-card-footer">
                    <span>{formatDateTime(monitor.last_checked_at, "Sem verificação")}</span>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-outline-light btn-icon-action"
                        onClick={() => checkMonitorNow(monitor)}
                        disabled={checkingMonitorId === monitor.id}
                      >
                        <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-light btn-icon-action"
                        onClick={() => openEditModal(monitor)}
                      >
                        <i className="bi bi-pencil" aria-hidden="true"></i>
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-icon-action"
                        onClick={() => setDeleteMonitor(monitor)}
                      >
                        <i className="bi bi-trash" aria-hidden="true"></i>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {filteredMonitors.length === 0 && (
              <div className="empty-state">Nenhum monitor encontrado para a busca.</div>
            )}
          </>
        )}
      </section>

      <MonitorFormModal
        isOpen={isFormOpen}
        mode={formMode}
        monitor={formMonitor}
        recipients={recipients}
        selectedRecipientIds={selectedRecipientIds}
        isRecipientsLoading={isRecipientsLoading}
        isSaving={isSaving}
        errorMessage={formError}
        onClose={closeFormModal}
        onSubmit={saveMonitor}
      />

      <DeleteConfirmModal
        monitor={deleteMonitor}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onCancel={() => {
          if (!isDeleting) {
            setDeleteMonitor(null);
            setDeleteError("");
          }
        }}
        onConfirm={confirmDeleteMonitor}
      />
    </div>
  );
}

export default MonitorsPage;
