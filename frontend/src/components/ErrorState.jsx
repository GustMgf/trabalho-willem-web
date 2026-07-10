function ErrorState({ message, onRetry }) {
  return (
    <section className="error-state">
      <div className="error-icon">
        <i className="bi bi-wifi-off" aria-hidden="true"></i>
      </div>
      <div>
        <h2>Não foi possível carregar os dados</h2>
        <p>{message}</p>
      </div>
      <button type="button" className="btn btn-primary action-button" onClick={onRetry}>
        <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
        Tentar novamente
      </button>
    </section>
  );
}

export default ErrorState;
