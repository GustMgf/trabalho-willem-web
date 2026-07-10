import { useEffect, useMemo, useState } from "react";

const emptyForm = {
  name: "",
  url: "",
  intervalMinutes: 5,
  isActive: true,
  sslExpiresAt: "",
  domainExpiresAt: "",
};

function validateForm(formData) {
  if (!formData.name.trim()) {
    return "Informe o nome do site.";
  }

  if (!formData.url.trim()) {
    return "Informe a URL do monitor.";
  }

  try {
    const parsedUrl = new URL(formData.url);

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return "A URL deve começar com http ou https.";
    }
  } catch {
    return "Informe uma URL válida.";
  }

  if (!Number.isInteger(Number(formData.intervalMinutes)) || Number(formData.intervalMinutes) < 1) {
    return "O intervalo deve ser um número inteiro maior ou igual a 1.";
  }

  return "";
}

function MonitorFormModal({
  isOpen,
  mode,
  monitor,
  recipients,
  selectedRecipientIds,
  isRecipientsLoading,
  isSaving,
  errorMessage,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState(emptyForm);
  const [localSelectedIds, setLocalSelectedIds] = useState([]);
  const [validationMessage, setValidationMessage] = useState("");

  const activeRecipients = useMemo(
    () => recipients.filter((recipient) => recipient.is_active),
    [recipients],
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setValidationMessage("");
    setFormData(
      monitor
        ? {
            name: monitor.name || "",
            url: monitor.url || "",
            intervalMinutes: monitor.interval_minutes || 5,
            isActive: Boolean(monitor.is_active),
            sslExpiresAt: monitor.ssl_expires_at?.slice(0, 10) || "",
            domainExpiresAt: monitor.domain_expires_at?.slice(0, 10) || "",
          }
        : emptyForm,
    );
    setLocalSelectedIds(selectedRecipientIds);
  }, [isOpen, monitor, selectedRecipientIds]);

  if (!isOpen) {
    return null;
  }

  function handleChange(event) {
    const { name, value, checked, type } = event.target;
    setFormData((currentData) => ({
      ...currentData,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function handleRecipientToggle(recipientId) {
    setLocalSelectedIds((currentIds) =>
      currentIds.includes(recipientId)
        ? currentIds.filter((id) => id !== recipientId)
        : [...currentIds, recipientId],
    );
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validationError = validateForm(formData);

    if (validationError) {
      setValidationMessage(validationError);
      return;
    }

    onSubmit({
      ...formData,
      intervalMinutes: Number(formData.intervalMinutes),
      recipientIds: localSelectedIds,
    });
  }

  return (
    <div className="modal-shell" role="dialog" aria-modal="true">
      <div className="modal-backdrop-custom" onClick={onClose}></div>
      <form className="app-modal monitor-modal" onSubmit={handleSubmit}>
        <div className="modal-header-custom">
          <div>
            <h2>{mode === "create" ? "Novo Monitor" : "Editar Monitor"}</h2>
            <p>Configure o site monitorado e seus destinatários de alerta.</p>
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
            <span className="visually-hidden">Fechar</span>
          </button>
        </div>

        <div className="modal-body-custom">
          {(validationMessage || errorMessage) && (
            <div className="form-error">
              <i className="bi bi-exclamation-triangle" aria-hidden="true"></i>
              {validationMessage || errorMessage}
            </div>
          )}

          <div className="row g-3">
            <div className="col-12">
              <label className="form-label" htmlFor="monitor-name">
                Nome do site
              </label>
              <input
                id="monitor-name"
                className="form-control app-input"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Exemplo: Site institucional"
              />
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="monitor-url">
                URL
              </label>
              <input
                id="monitor-url"
                className="form-control app-input"
                name="url"
                value={formData.url}
                onChange={handleChange}
                placeholder="https://example.com"
              />
            </div>

            <div className="col-md-6">
              <label className="form-label" htmlFor="monitor-interval">
                Intervalo em minutos
              </label>
              <input
                id="monitor-interval"
                className="form-control app-input"
                name="intervalMinutes"
                type="number"
                min="1"
                step="1"
                value={formData.intervalMinutes}
                onChange={handleChange}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label" htmlFor="monitor-ssl">
                Vencimento SSL
              </label>
              <input
                id="monitor-ssl"
                className="form-control app-input"
                name="sslExpiresAt"
                type="date"
                value={formData.sslExpiresAt}
                onChange={handleChange}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label" htmlFor="monitor-domain">
                Vencimento do domínio
              </label>
              <input
                id="monitor-domain"
                className="form-control app-input"
                name="domainExpiresAt"
                type="date"
                value={formData.domainExpiresAt}
                onChange={handleChange}
              />
            </div>

            <div className="col-md-6 d-flex align-items-end">
              <div className="form-check form-switch app-switch">
                <input
                  id="monitor-active"
                  className="form-check-input"
                  name="isActive"
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={handleChange}
                />
                <label className="form-check-label" htmlFor="monitor-active">
                  Monitor ativo
                </label>
              </div>
            </div>
          </div>

          <section className="recipient-selector">
            <div>
              <h3>Destinatários de alerta</h3>
              <p>Selecione os destinatários ativos que receberão alertas deste monitor.</p>
            </div>

            {isRecipientsLoading ? (
              <div className="inline-loading">Carregando destinatários...</div>
            ) : activeRecipients.length === 0 ? (
              <div className="empty-state compact">Nenhum destinatário ativo disponível.</div>
            ) : (
              <div className="recipient-list">
                {activeRecipients.map((recipient) => (
                  <label className="recipient-option" key={recipient.id}>
                    <input
                      type="checkbox"
                      checked={localSelectedIds.includes(recipient.id)}
                      onChange={() => handleRecipientToggle(recipient.id)}
                    />
                    <span>
                      <strong>{recipient.name}</strong>
                      <small>{recipient.email}</small>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="modal-footer-custom">
          <button type="button" className="btn btn-outline-light btn-details" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary action-button" disabled={isSaving}>
            {isSaving ? "Salvando..." : mode === "create" ? "Criar monitor" : "Salvar alterações"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default MonitorFormModal;
