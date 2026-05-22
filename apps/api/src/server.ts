import "dotenv/config";
import { createApp } from "./app.js";
import { PrismaDatabase } from "./db/prisma-database.js";

process.env.DATABASE_URL ??= "postgresql://interview:interview@localhost:5432/interview_tracker?schema=public";

const port = Number(process.env.API_PORT ?? 4100);
const app = createApp({ database: new PrismaDatabase(), jwtSecret: process.env.JWT_SECRET });

app.listen(port, () => {
  console.log(`InterviewTracker API listening on ${port}`);
});
