const { spawnSync } = require("node:child_process");

const result = spawnSync("docker", ["version", "--format", "{{.Server.Version}}"], {
  encoding: "utf8",
  shell: process.platform === "win32"
});

if (result.status === 0 && result.stdout.trim()) {
  process.exit(0);
}

const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();

console.error("\nDocker is not reachable.");
console.error("Start Docker Desktop and wait until it reports that the engine is running, then run this command again.");

if (output) {
  console.error("\nDocker output:");
  console.error(output);
}

process.exit(1);
