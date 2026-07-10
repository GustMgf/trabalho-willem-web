import { NavLink } from "react-router-dom";

const navigationItems = [
  { to: "/dashboard", label: "Visão Geral", icon: "bi-grid-1x2-fill" },
  { to: "/monitores", label: "Monitores", icon: "bi-display" },
  { to: "/historico", label: "Histórico", icon: "bi-clock-history" },
  { to: "/alertas", label: "Alertas", icon: "bi-bell" },
  { to: "/destinatarios", label: "Destinatários", icon: "bi-people" },
];

function AppSidebar({ isOpen, onClose, onNavigate }) {
  return (
    <>
      <aside className={`app-sidebar ${isOpen ? "is-open" : ""}`}>
        <div className="sidebar-header">
          <div className="brand-mark">
            <i className="bi bi-activity" aria-hidden="true"></i>
          </div>
          <div>
            <div className="brand-name">MonitorFlow</div>
            <div className="brand-caption">Monitoramento web</div>
          </div>
          <button
            type="button"
            className="btn btn-icon sidebar-close d-lg-none"
            onClick={onClose}
            aria-label="Fechar menu"
          >
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Navegação principal">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
              onClick={onNavigate}
            >
              <i className={`bi ${item.icon}`} aria-hidden="true"></i>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      {isOpen && (
        <button
          type="button"
          className="sidebar-backdrop d-lg-none"
          onClick={onClose}
          aria-label="Fechar menu"
        />
      )}
    </>
  );
}

export default AppSidebar;
