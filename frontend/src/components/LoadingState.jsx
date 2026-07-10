function LoadingState({ message = "Carregando dados..." }) {
  return (
    <div className="loading-state">
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">Carregando</span>
      </div>
      <span>{message}</span>
    </div>
  );
}

export default LoadingState;
