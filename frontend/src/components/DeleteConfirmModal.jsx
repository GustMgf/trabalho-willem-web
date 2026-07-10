function DeleteConfirmModal({
  monitor,
  item,
  title = "Excluir monitor",
  description = "Esta ação removerá o monitor selecionado.",
  confirmLabel = "Excluir monitor",
  getItemLabel,
  isDeleting,
  errorMessage,
  onCancel,
  onConfirm,
}) {
  const selectedItem = item || monitor;

  if (!selectedItem) {
    return null;
  }

  const itemLabel = getItemLabel
    ? getItemLabel(selectedItem)
    : selectedItem.name;

  return (
    <div className="modal-shell" role="dialog" aria-modal="true">
      <div className="modal-backdrop-custom" onClick={onCancel}></div>
      <div className="app-modal confirm-modal">
        <div className="modal-header-custom">
          <div>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
          <button type="button" className="btn btn-icon" onClick={onCancel}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
            <span className="visually-hidden">Fechar</span>
          </button>
        </div>

        <div className="modal-body-custom">
          <p className="confirm-copy">
            Deseja excluir <strong>{itemLabel}</strong>?
          </p>

          {errorMessage && (
            <div className="form-error">
              <i className="bi bi-exclamation-triangle" aria-hidden="true"></i>
              {errorMessage}
            </div>
          )}
        </div>

        <div className="modal-footer-custom">
          <button type="button" className="btn btn-outline-light btn-details" onClick={onCancel}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-danger action-button danger-button"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? "Excluindo..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteConfirmModal;
