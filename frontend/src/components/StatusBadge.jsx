const statusConfig = {
  online: {
    label: "Online",
    className: "status-online",
    icon: "bi-check-circle-fill",
  },
  offline: {
    label: "Offline",
    className: "status-offline",
    icon: "bi-x-circle-fill",
  },
  unknown: {
    label: "Desconhecido",
    className: "status-unknown",
    icon: "bi-question-circle-fill",
  },
};

function StatusBadge({ status }) {
  const normalizedStatus = status || "unknown";
  const config = statusConfig[normalizedStatus] || statusConfig.unknown;

  return (
    <span className={`status-badge ${config.className}`}>
      <i className={`bi ${config.icon}`} aria-hidden="true"></i>
      {config.label}
    </span>
  );
}

export default StatusBadge;
