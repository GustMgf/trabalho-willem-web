function ToastMessage({ message, type = "success", onClose }) {
  if (!message) {
    return null;
  }

  const icon = type === "success" ? "bi-check-circle" : "bi-exclamation-triangle";

  return (
    <div className={`toast-message toast-${type}`} role="status">
      <i className={`bi ${icon}`} aria-hidden="true"></i>
      <span>{message}</span>
      <button type="button" className="btn btn-icon-sm" onClick={onClose}>
        <i className="bi bi-x" aria-hidden="true"></i>
        <span className="visually-hidden">Fechar mensagem</span>
      </button>
    </div>
  );
}

export default ToastMessage;
