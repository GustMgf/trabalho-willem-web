import { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";

import AppSidebar from "./components/AppSidebar";
import Header from "./components/Header";
import { useAuth } from "./hooks/useAuth";
import AlertsPage from "./pages/AlertsPage";
import DashboardPage from "./pages/DashboardPage";
import HistoryPage from "./pages/HistoryPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import MonitorsPage from "./pages/MonitorsPage";
import NotFoundPage from "./pages/NotFoundPage";
import RecipientsPage from "./pages/RecipientsPage";
import RegisterPage from "./pages/RegisterPage";
import api from "./services/api";

const pageTitles = {
  "/dashboard": "Visão Geral",
  "/monitores": "Monitores",
  "/historico": "Histórico",
  "/alertas": "Alertas",
  "/destinatarios": "Destinatários",
};

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, logout, user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [apiConnected, setApiConnected] = useState(null);

  const currentTitle = useMemo(
    () => pageTitles[location.pathname] || "Página não encontrada",
    [location.pathname],
  );
  const isDashboard = location.pathname === "/dashboard";

  useEffect(() => {
    if (!isAuthenticated) {
      setApiConnected(null);
      return undefined;
    }

    let isCurrentRequest = true;
    setApiConnected(null);

    api
      .get("/health")
      .then(() => {
        if (isCurrentRequest) {
          setApiConnected(true);
        }
      })
      .catch(() => {
        if (isCurrentRequest) {
          setApiConnected(false);
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [isAuthenticated, location.pathname, refreshKey]);

  function handleRefresh() {
    setRefreshKey((currentValue) => currentValue + 1);
  }

  function handleNavigate() {
    setSidebarOpen(false);
  }

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  function renderPanelPage(pageElement) {
    if (!isAuthenticated) {
      return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return (
      <div className="app-shell">
        <AppSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onNavigate={handleNavigate}
        />

        <div className="app-main">
          <Header
            title={currentTitle}
            apiConnected={apiConnected}
            isRefreshing={isRefreshing}
            showRefresh={isDashboard}
            onMenuClick={() => setSidebarOpen(true)}
            onRefresh={handleRefresh}
            onLogout={handleLogout}
            user={user}
          />

          <main className="content-area">{pageElement}</main>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cadastro" element={<RegisterPage />} />
      <Route
        path="/dashboard"
        element={renderPanelPage(
          <DashboardPage
            refreshKey={refreshKey}
            onApiStatusChange={setApiConnected}
            onLoadingChange={setIsRefreshing}
          />,
        )}
      />
      <Route path="/monitores" element={renderPanelPage(<MonitorsPage />)} />
      <Route path="/historico" element={renderPanelPage(<HistoryPage />)} />
      <Route path="/alertas" element={renderPanelPage(<AlertsPage />)} />
      <Route path="/destinatarios" element={renderPanelPage(<RecipientsPage />)} />
      <Route path="*" element={renderPanelPage(<NotFoundPage />)} />
    </Routes>
  );
}

export default App;
