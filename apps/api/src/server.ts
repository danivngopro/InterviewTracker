import "dotenv/config";
import { createApp } from "./app.js";
import { PrismaDatabase } from "./db/prisma-database.js";

const port = Number(process.env.API_PORT ?? 4000);
const app = createApp({ database: new PrismaDatabase(), jwtSecret: process.env.JWT_SECRET });

app.listen(port, () => {
  console.log(`InterviewTracker API listening on ${port}`);
});
