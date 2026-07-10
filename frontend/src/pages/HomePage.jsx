import { Link } from "react-router-dom";

const monitoredData = [
  { label: "Disponibilidade", value: "Online ou offline", icon: "bi-broadcast" },
  { label: "Resposta", value: "Código HTTP e latência", icon: "bi-speedometer2" },
  { label: "Vencimentos", value: "SSL e domínio", icon: "bi-calendar-check" },
];

const features = [
  {
    icon: "bi-globe2",
    title: "Monitores por site",
    text: "Cadastre a URL, defina o intervalo e acompanhe cada serviço separadamente.",
  },
  {
    icon: "bi-clock-history",
    title: "Histórico de verificações",
    text: "Consulte status, código HTTP, tempo de resposta e erros de cada execução.",
  },
  {
    icon: "bi-envelope-paper",
    title: "Alertas por e-mail",
    text: "Avise os destinatários associados quando um site cair ou voltar a responder.",
  },
  {
    icon: "bi-shield-check",
    title: "Prazos importantes",
    text: "Registre o vencimento do certificado SSL e do domínio de cada monitor.",
  },
];

const steps = [
  {
    title: "Cadastre o monitor",
    text: "Informe o nome, a URL e o intervalo entre verificações.",
  },
  {
    title: "Escolha quem será avisado",
    text: "Associe um ou mais destinatários ativos ao monitor.",
  },
  {
    title: "Acompanhe os resultados",
    text: "Consulte o painel, o histórico e os alertas enviados.",
  },
];

function HomePage() {
  return (
    <div className="home-page">
      <header className="home-header">
        <Link className="home-brand" to="/">
          <span className="home-brand-mark">
            <i className="bi bi-activity" aria-hidden="true"></i>
          </span>
          <span>MonitorFlow</span>
        </Link>

        <nav className="home-nav" aria-label="Navegação principal">
          <a href="#recursos">Recursos</a>
          <a href="#como-funciona">Como funciona</a>
          <a href="#sobre">Sobre</a>
        </nav>

        <div className="home-header-actions">
          <Link className="btn btn-outline-light home-secondary-button" to="/login">
            Entrar
          </Link>
          <Link className="btn btn-primary home-header-button" to="/cadastro">
            Criar conta
          </Link>
        </div>
      </header>

      <main>
        <section className="home-hero">
          <div className="home-hero-content">
            <span className="home-kicker">Monitoramento web em um só lugar</span>
            <h1>Saiba quando seus sites precisam de atenção.</h1>
            <p>
              O MonitorFlow verifica a disponibilidade dos seus serviços, guarda o
              histórico e envia alertas de queda e recuperação por e-mail.
            </p>

            <div className="home-hero-actions">
              <Link className="btn btn-primary home-primary-button" to="/cadastro">
                Começar agora
              </Link>
              <Link className="btn btn-outline-light home-secondary-button" to="/login">
                Já tenho uma conta
              </Link>
            </div>
          </div>

          <aside className="home-hero-panel" aria-label="Dados acompanhados pelo MonitorFlow">
            <div className="home-panel-heading">
              <span>O que você acompanha</span>
              <strong>Dados de cada verificação</strong>
            </div>
            <div className="home-panel-grid">
              {monitoredData.map((item) => (
                <article className="home-signal-card" key={item.label}>
                  <i className={`bi ${item.icon}`} aria-hidden="true"></i>
                  <div>
                    <h2>{item.label}</h2>
                    <p>{item.value}</p>
                  </div>
                </article>
              ))}
            </div>
          </aside>
        </section>

        <section className="home-section" id="recursos">
          <div className="home-section-heading">
            <span className="home-kicker">Recursos</span>
            <h2>As informações necessárias para acompanhar seus serviços.</h2>
          </div>

          <div className="home-feature-grid">
            {features.map((feature) => (
              <article className="home-feature-card" key={feature.title}>
                <i className={`bi ${feature.icon}`} aria-hidden="true"></i>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="home-section" id="como-funciona">
          <div className="home-section-heading">
            <span className="home-kicker">Como funciona</span>
            <h2>Do primeiro cadastro ao acompanhamento diário.</h2>
          </div>

          <div className="home-steps">
            {steps.map((step, index) => (
              <article className="home-step" key={step.title}>
                <span>{index + 1}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="home-section home-about-section" id="sobre">
          <div>
            <span className="home-kicker">Sobre o projeto</span>
            <h2>Um sistema acadêmico com um fluxo completo de monitoramento.</h2>
          </div>
          <p>
            O MonitorFlow reúne frontend em React, API Node.js, PostgreSQL, verificações
            agendadas e envio local de e-mails. Cada conta mantém seus próprios monitores,
            destinatários e registros.
          </p>
        </section>

        <section className="home-final-cta">
          <div>
            <span className="home-kicker">Primeiro monitor</span>
            <h2>Cadastre uma conta e comece a acompanhar seus sites.</h2>
          </div>
          <Link className="btn btn-primary home-primary-button" to="/cadastro">
            Criar conta
          </Link>
        </section>
      </main>

      <footer className="home-footer">
        <strong>MonitorFlow</strong>
        <span>Projeto acadêmico de monitoramento web</span>
        <span>React · Node.js · PostgreSQL · Docker</span>
      </footer>
    </div>
  );
}

export default HomePage;
