const net = require("node:net");

const host = process.env.POSTGRES_HOST ?? "localhost";
const port = Number(process.env.POSTGRES_PORT ?? 5432);
const timeoutMs = Number(process.env.POSTGRES_CHECK_TIMEOUT_MS ?? 2500);

const socket = net.createConnection({ host, port });

const fail = (error) => {
  socket.destroy();
  console.error(`\nPostgres is not reachable at ${host}:${port}.`);
  console.error("Start the database first, then run migrations again.");
  console.error("\nOptions:");
  console.error("- Docker infra: npm run dev:infra");
  console.error("- Postgres only: npm run dev:db");
  console.error("- Local Postgres: make sure it is listening on localhost:5432");

  if (error?.message) {
    console.error(`\nConnection error: ${error.message}`);
  }

  process.exit(1);
};

socket.setTimeout(timeoutMs);
socket.once("connect", () => {
  socket.end();
  process.exit(0);
});
socket.once("timeout", () => fail(new Error(`Timed out after ${timeoutMs}ms`)));
socket.once("error", fail);
