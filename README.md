# InterviewTracker

## Run Modes

### Docker + Local App Development

Use this mode when you want infrastructure in Docker, but the API and frontend running locally with fast TypeScript/Vite dev loops.

Docker Desktop must be running before starting Docker-backed infrastructure.

Start Postgres and the local-dev Nginx proxy:

```bash
npm run dev:infra
```

Apply migrations:

```bash
npm run dev:migrate
```

Run the API in one terminal:

```bash
npm run dev
```

Run the frontend in another terminal:

```bash
npm run dev:frontend
```

Local URLs:

- Frontend direct: `http://localhost:5173`
- API direct: `http://localhost:4100`
- Nginx proxy to local frontend/API: `http://localhost:8080`

Stop the Docker infrastructure:

```bash
npm run dev:infra:stop
```

### Postgres Only In Docker

Docker Desktop must be running before starting Docker-backed infrastructure.

Start Postgres first:

```bash
npm run dev:db
```

Apply migrations:

```bash
npm run dev:migrate
```

Then run the API in one terminal:

```bash
npm run dev
```

Run the frontend in another terminal:

```bash
npm run dev:frontend
```

Local URLs:

- Frontend: `http://localhost:5173`
- API: `http://localhost:4100`

### Full Docker

Docker Compose still runs the production-style stack through Nginx with API, web, Postgres, and Nginx all containerized:

```bash
docker compose up -d --build
```

Docker URL:

- App through Nginx: `http://localhost:8080`

Do not run full Docker mode and Docker + local Nginx mode at the same time because both Nginx services bind `localhost:8080`.
