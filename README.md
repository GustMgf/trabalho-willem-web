## Execução com Docker Compose

Para iniciar todo o ambiente do MonitorFlow com PostgreSQL, MailHog, backend e frontend:

```bash
docker compose up --build
```

URLs principais:

- Frontend: http://localhost:5173/dashboard
- Backend health: http://localhost:3001/api/health
- MailHog: http://localhost:8025

Para parar os containers mantendo os dados locais do banco:

```bash
docker compose down
```

Opcionalmente, para parar os containers e apagar também o volume local do PostgreSQL:

```bash
docker compose down -v
```

Atenção: `docker compose down -v` remove os dados locais persistidos do banco.
