import { useCallback, useEffect, useMemo, useState } from "react";

import DeleteConfirmModal from "../components/DeleteConfirmModal";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import RecipientFormModal from "../components/RecipientFormModal";
import ToastMessage from "../components/ToastMessage";
import api from "../services/api";
import { getApiErrorMessage } from "../services/apiError";
import { formatCount, formatDateTime } from "../utils/formatters";

function RecipientsPage() {
  const [recipients, setRecipients] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState("create");
  const [formRecipient, setFormRecipient] = useState(null);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deleteRecipient, setDeleteRecipient] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const loadRecipients = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await api.get("/recipients");
      setRecipients(response.data.data || []);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          "Não foi possível carregar os destinatários. Tente novamente em instantes.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecipients();
  }, [loadRecipients]);

  const filteredRecipients = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    if (!normalizedSearch) {
      return recipients;
    }

    return recipients.filter((recipient) => {
      return (
        recipient.name.toLowerCase().includes(normalizedSearch) ||
        recipient.email.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [recipients, searchTerm]);

  function openCreateModal() {
    setFormMode("create");
    setFormRecipient(null);
    setFormError("");
    setIsFormOpen(true);
  }

  function openEditModal(recipient) {
    setFormMode("edit");
    setFormRecipient(recipient);
    setFormError("");
    setIsFormOpen(true);
  }

  function closeFormModal() {
    if (isSaving) {
      return;
    }

    setIsFormOpen(false);
    setFormRecipient(null);
    setFormError("");
  }

  async function saveRecipient(formData) {
    setIsSaving(true);
    setFormError("");

    try {
      if (formMode === "create") {
        await api.post("/recipients", formData);
      } else {
        await api.put(`/recipients/${formRecipient.id}`, formData);
      }

      setIsFormOpen(false);
      await loadRecipients();
      setFeedback({
        type: "success",
        message:
          formMode === "create"
            ? "Destinatário criado com sucesso."
            : "Destinatário atualizado com sucesso.",
      });
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, "Não foi possível salvar o destinatário."),
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDeleteRecipient() {
    if (!deleteRecipient) {
      return;
    }

    setIsDeleting(true);
    setDeleteError("");

    try {
      await api.delete(`/recipients/${deleteRecipient.id}`);
      setDeleteRecipient(null);
      await loadRecipients();
      setFeedback({
        type: "success",
        message: "Destinatário excluído com sucesso.",
      });
    } catch (error) {
      setDeleteError(
        getApiErrorMessage(error, "Não foi possível excluir o destinatário."),
      );
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading && recipients.length === 0) {
    return <LoadingState message="Carregando destinatários..." />;
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} onRetry={loadRecipients} />;
  }

  return (
    <div className="recipients-page">
      <ToastMessage
        message={feedback?.message}
        type={feedback?.type}
        onClose={() => setFeedback(null)}
      />

      <section className="page-toolbar panel">
        <div>
          <h2>Destinatários</h2>
          <p>{formatCount(recipients.length, "contato disponível", "contatos disponíveis")}.</p>
        </div>

        <div className="toolbar-actions">
          <div className="search-box">
            <i className="bi bi-search" aria-hidden="true"></i>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Buscar por nome ou e-mail"
            />
          </div>
          <button type="button" className="btn btn-outline-light btn-details" onClick={loadRecipients}>
            <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
            Atualizar
          </button>
          <button type="button" className="btn btn-primary action-button" onClick={openCreateModal}>
            <i className="bi bi-plus-lg" aria-hidden="true"></i>
            Novo destinatário
          </button>
        </div>
      </section>

      <section className="panel recipients-management-panel">
        <div className="panel-header">
          <div>
            <h2>Lista de destinatários</h2>
            <p>
              {formatCount(
                filteredRecipients.length,
                "destinatário exibido",
                "destinatários exibidos",
              )}.
            </p>
          </div>
        </div>

        {recipients.length === 0 ? (
          <div className="empty-action-state">
            <i className="bi bi-people" aria-hidden="true"></i>
            <h3>Nenhum destinatário cadastrado ainda.</h3>
            <p>Crie o primeiro destinatário para receber alertas por e-mail.</p>
            <button type="button" className="btn btn-primary action-button" onClick={openCreateModal}>
              Novo destinatário
            </button>
          </div>
        ) : (
          <>
            <div className="table-responsive recipients-table-wrap">
              <table className="table dashboard-table align-middle">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>E-mail</th>
                    <th>Situação</th>
                    <th>Cadastro</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecipients.map((recipient) => (
                    <tr key={recipient.id}>
                      <td className="site-name">{recipient.name}</td>
                      <td className="url-cell recipient-email-cell">{recipient.email}</td>
                      <td>
                        <span className={`state-pill ${recipient.is_active ? "active-success" : "inactive"}`}>
                          {recipient.is_active ? "Ativo" : "Inativo"}
                        </span>
                      </td>
                      <td>{formatDateTime(recipient.created_at, "Sem data")}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-outline-light btn-icon-action"
                            onClick={() => openEditModal(recipient)}
                            title="Editar"
                          >
                            <i className="bi bi-pencil" aria-hidden="true"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-icon-action"
                            onClick={() => {
                              setDeleteRecipient(recipient);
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

            <div className="recipient-card-list">
              {filteredRecipients.map((recipient) => (
                <article className="monitor-mobile-card" key={recipient.id}>
                  <div className="d-flex justify-content-between gap-3">
                    <div>
                      <h3>{recipient.name}</h3>
                      <p>{recipient.email}</p>
                    </div>
                    <span className={`state-pill ${recipient.is_active ? "active-success" : "inactive"}`}>
                      {recipient.is_active ? "Ativo" : "Inativo"}
                    </span>
                  </div>
                  <dl>
                    <div>
                      <dt>Cadastro</dt>
                      <dd>{formatDateTime(recipient.created_at, "Sem data")}</dd>
                    </div>
                  </dl>
                  <div className="mobile-card-footer">
                    <span>Destinatário de alerta</span>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-outline-light btn-icon-action"
                        onClick={() => openEditModal(recipient)}
                      >
                        <i className="bi bi-pencil" aria-hidden="true"></i>
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-icon-action"
                        onClick={() => setDeleteRecipient(recipient)}
                      >
                        <i className="bi bi-trash" aria-hidden="true"></i>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {filteredRecipients.length === 0 && (
              <div className="empty-state">Nenhum destinatário encontrado para a busca.</div>
            )}
          </>
        )}
      </section>

      <RecipientFormModal
        isOpen={isFormOpen}
        mode={formMode}
        recipient={formRecipient}
        isSaving={isSaving}
        errorMessage={formError}
        onClose={closeFormModal}
        onSubmit={saveRecipient}
      />

      <DeleteConfirmModal
        item={deleteRecipient}
        title="Excluir destinatário"
        description="Esta ação removerá o destinatário selecionado."
        confirmLabel="Excluir destinatário"
        getItemLabel={(recipient) => `${recipient.name} (${recipient.email})`}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onCancel={() => {
          if (!isDeleting) {
            setDeleteRecipient(null);
            setDeleteError("");
          }
        }}
        onConfirm={confirmDeleteRecipient}
      />
    </div>
  );
}

export default RecipientsPage;
