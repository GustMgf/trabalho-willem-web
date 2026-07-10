import { useEffect, useState } from "react";

const emptyForm = {
  name: "",
  email: "",
  isActive: true,
};

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateForm(formData) {
  if (!formData.name.trim()) {
    return "Informe o nome do destinatário.";
  }

  if (!formData.email.trim()) {
    return "Informe o e-mail do destinatário.";
  }

  if (!validateEmail(formData.email.trim())) {
    return "Informe um e-mail válido.";
  }

  return "";
}

function RecipientFormModal({
  isOpen,
  mode,
  recipient,
  isSaving,
  errorMessage,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState(emptyForm);
  const [validationMessage, setValidationMessage] = useState("");

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setValidationMessage("");
    setFormData(
      recipient
        ? {
            name: recipient.name || "",
            email: recipient.email || "",
            isActive: Boolean(recipient.is_active),
          }
        : emptyForm,
    );
  }, [isOpen, recipient]);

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

  function handleSubmit(event) {
    event.preventDefault();
    const validationError = validateForm(formData);

    if (validationError) {
      setValidationMessage(validationError);
      return;
    }

    onSubmit({
      name: formData.name.trim(),
      email: formData.email.trim(),
      isActive: formData.isActive,
    });
  }

  return (
    <div className="modal-shell" role="dialog" aria-modal="true">
      <div className="modal-backdrop-custom" onClick={onClose}></div>
      <form className="app-modal recipient-modal" onSubmit={handleSubmit}>
        <div className="modal-header-custom">
          <div>
            <h2>{mode === "create" ? "Novo Destinatário" : "Editar Destinatário"}</h2>
            <p>Configure o e-mail que receberá alertas do MonitorFlow.</p>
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
              <label className="form-label" htmlFor="recipient-name">
                Nome
              </label>
              <input
                id="recipient-name"
                className="form-control app-input"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Exemplo: Equipe de Operações"
              />
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="recipient-email">
                E-mail
              </label>
              <input
                id="recipient-email"
                className="form-control app-input"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="alertas@example.com"
              />
            </div>

            <div className="col-12">
              <div className="form-check form-switch app-switch">
                <input
                  id="recipient-active"
                  className="form-check-input"
                  name="isActive"
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={handleChange}
                />
                <label className="form-check-label" htmlFor="recipient-active">
                  Destinatário ativo
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer-custom">
          <button type="button" className="btn btn-outline-light btn-details" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary action-button" disabled={isSaving}>
            {isSaving
              ? "Salvando..."
              : mode === "create"
                ? "Criar destinatário"
                : "Salvar alterações"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default RecipientFormModal;
