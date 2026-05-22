import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { InMemoryDatabase } from "../db/in-memory-database.js";

describe("InterviewTracker API", () => {
  let database: InMemoryDatabase;
  let agent: ReturnType<typeof request.agent>;

  beforeEach(() => {
    database = new InMemoryDatabase();
    agent = request.agent(createApp({ database, jwtSecret: "test-secret" }));
  });

  it("rejects invalid process payloads with zod validation details", async () => {
    await agent
      .post("/api/auth/register")
      .send({ email: "dev@example.com", password: "Password123!" })
      .expect(201);

    const response = await agent
      .post("/api/processes")
      .send({
        companyName: "",
        positionName: "Frontend Engineer",
        level: "principal",
        workMode: "hybrid",
        hybridDays: 8,
        overallStatus: "active"
      })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "companyName" }),
        expect.objectContaining({ path: "level" }),
        expect.objectContaining({ path: "hybridDays" })
      ])
    );
  });

  it("protects process routes until a user is authenticated", async () => {
    const response = await request(createApp({ database, jwtSecret: "test-secret" }))
      .get("/api/processes")
      .expect(401);

    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("loads, validates, and updates account settings", async () => {
    await agent
      .post("/api/auth/register")
      .send({ email: "dev@example.com", password: "Password123!" })
      .expect(201);

    await agent.get("/api/settings").expect(200).expect(({ body }) => {
      expect(body.data).toMatchObject({
        theme: "light",
        density: "comfortable",
        currency: "ILS",
        calendarWindow: 60
      });
    });

    await agent
      .patch("/api/settings")
      .send({ theme: "dark", density: "compact", currency: "USD", calendarWindow: 30 })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data).toMatchObject({
          theme: "dark",
          density: "compact",
          currency: "USD",
          calendarWindow: 30
        });
      });

    await agent.patch("/api/settings").send({ theme: "system", calendarWindow: 14 }).expect(400);
  });

  it("supports register, login, process creation, stage updates, and deletion", async () => {
    await agent
      .post("/api/auth/register")
      .send({ email: "dev@example.com", password: "Password123!" })
      .expect(201);

    await agent.post("/api/auth/logout").expect(204);
    await agent
      .post("/api/auth/login")
      .send({ email: "dev@example.com", password: "Password123!" })
      .expect(200);

    const created = await agent
      .post("/api/processes")
      .send({
        companyName: "Acme Cloud",
        positionName: "Frontend Engineer",
        level: "mid",
        description: "Product platform role",
        workMode: "hybrid",
        hybridDays: 2,
        salaryMin: 18000,
        salaryMax: 24000,
        salaryNotes: "ILS monthly",
        overallStatus: "active"
      })
      .expect(201);

    const processId = created.body.data.id;
    const stage = await agent
      .post(`/api/processes/${processId}/stages`)
      .send({
        name: "Technical Interview",
        status: "pending",
        description: "React and API design",
        scheduledAt: "2026-06-01T09:00:00.000Z"
      })
      .expect(201);

    await agent
      .patch(`/api/stages/${stage.body.data.id}`)
      .send({
        status: "passed",
        feedbackNotes: "Strong system design discussion",
        lessonsLearned: "Prepare a shorter explanation for cache invalidation.",
        noteTags: ["System design", "Communication"]
      })
      .expect(200);

    const loaded = await agent.get(`/api/processes/${processId}`).expect(200);
    expect(loaded.body.data.stages[0]).toMatchObject({
      name: "Technical Interview",
      status: "passed",
      lessonsLearned: "Prepare a shorter explanation for cache invalidation.",
      noteTags: ["System design", "Communication"]
    });

    await agent.delete(`/api/processes/${processId}`).expect(204);
    await agent.get("/api/processes").expect(200).expect(({ body }) => {
      expect(body.data).toEqual([]);
    });
  });

  it("prevents users from reading or mutating another user's processes", async () => {
    await agent
      .post("/api/auth/register")
      .send({ email: "owner@example.com", password: "Password123!" })
      .expect(201);

    const created = await agent
      .post("/api/processes")
      .send({
        companyName: "Northwind AI",
        positionName: "Backend Engineer",
        level: "senior",
        workMode: "remote",
        overallStatus: "active"
      })
      .expect(201);

    const otherUser = request.agent(createApp({ database, jwtSecret: "test-secret" }));
    await otherUser
      .post("/api/auth/register")
      .send({ email: "other@example.com", password: "Password123!" })
      .expect(201);

    await otherUser.get(`/api/processes/${created.body.data.id}`).expect(404);
    await otherUser.patch(`/api/processes/${created.body.data.id}`).send({ companyName: "Changed" }).expect(404);
  });

  it("reorders stages into stable one-based order values", async () => {
    await agent
      .post("/api/auth/register")
      .send({ email: "dev@example.com", password: "Password123!" })
      .expect(201);

    const process = await agent
      .post("/api/processes")
      .send({
        companyName: "Atlas Fintech",
        positionName: "Full Stack Engineer",
        level: "junior",
        workMode: "onsite",
        overallStatus: "active"
      })
      .expect(201);

    const hr = await agent.post(`/api/processes/${process.body.data.id}/stages`).send({ name: "HR Screen" }).expect(201);
    const tech = await agent.post(`/api/processes/${process.body.data.id}/stages`).send({ name: "Technical Interview" }).expect(201);
    const final = await agent.post(`/api/processes/${process.body.data.id}/stages`).send({ name: "Final Interview" }).expect(201);

    const response = await agent
      .patch(`/api/processes/${process.body.data.id}/stages/reorder`)
      .send({ stageIds: [final.body.data.id, hr.body.data.id, tech.body.data.id] })
      .expect(200);

    expect(response.body.data.stages.map((stage: { id: string; order: number }) => [stage.id, stage.order])).toEqual([
      [final.body.data.id, 1],
      [hr.body.data.id, 2],
      [tech.body.data.id, 3]
    ]);
  });
});
