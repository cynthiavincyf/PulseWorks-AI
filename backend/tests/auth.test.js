import request from "supertest";
import app from "../app.js";
import User from "../models/User.js";
import { clearTestDB, startTestDB, stopTestDB } from "./dbHelper.js";

describe("Auth & HttpOnly Cookie API", () => {
  beforeAll(async () => {
    await startTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await stopTestDB();
  });

  test("GET /api/health returns 200 ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  test("POST /api/auth/register creates employee and sets HttpOnly cookie without exposing token in JSON", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Alice Employee",
      email: "alice@pulseworks.dev",
      password: "Password123!",
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeUndefined();
    expect(res.body.user.role).toBe("employee");

    const cookies = res.headers["set-cookie"] || [];
    expect(cookies.some((c) => c.includes("token=") && /httponly/i.test(c))).toBe(true);
  });

  test("POST /api/auth/register rejects invalid fields and duplicate email addresses", async () => {
    const invalid = await request(app).post("/api/auth/register").send({
      name: { $ne: "" },
      email: "invalid@pulseworks.dev",
      password: "Password123!",
    });
    expect(invalid.status).toBe(400);

    await User.create({
      name: "Existing User",
      email: "duplicate@pulseworks.dev",
      password: "Password123!",
    });

    const duplicate = await request(app).post("/api/auth/register").send({
      name: "Duplicate User",
      email: "duplicate@pulseworks.dev",
      password: "Password123!",
    });
    expect(duplicate.status).toBe(409);
  });

  test("POST /api/auth/login rejects invalid password and accepts valid credentials", async () => {
    await User.create({
      name: "Bob User",
      email: "bob@pulseworks.dev",
      password: "Password123!",
    });

    const badRes = await request(app).post("/api/auth/login").send({
      email: "bob@pulseworks.dev",
      password: "WrongPassword!",
    });
    expect(badRes.status).toBe(401);

    const okRes = await request(app).post("/api/auth/login").send({
      email: "bob@pulseworks.dev",
      password: "Password123!",
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.user.email).toBe("bob@pulseworks.dev");
    expect(okRes.headers["set-cookie"].some((c) => /httponly/i.test(c))).toBe(true);
  });

  test("GET /api/auth/me enforces valid HttpOnly cookie and logout clears cookie", async () => {
    const agent = request.agent(app);

    const missing = await request(app).get("/api/auth/me");
    expect(missing.status).toBe(401);

    const invalid = await request(app)
      .get("/api/auth/me")
      .set("Cookie", "token=invalid.jwt.value");
    expect(invalid.status).toBe(401);

    await agent.post("/api/auth/register").send({
      name: "Cookie Tester",
      email: "cookie@pulseworks.dev",
      password: "Password123!",
    });

    const meRes = await agent.get("/api/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe("cookie@pulseworks.dev");

    const logoutRes = await agent.post("/api/auth/logout");
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers["set-cookie"].some((cookie) => /token=;/i.test(cookie))).toBe(true);

    const afterLogout = await agent.get("/api/auth/me");
    expect(afterLogout.status).toBe(401);
  });

  test("Deactivated users cannot log in", async () => {
    await User.create({
      name: "Inactive User",
      email: "inactive@pulseworks.dev",
      password: "Password123!",
      isActive: false,
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "inactive@pulseworks.dev",
      password: "Password123!",
    });
    expect(res.status).toBe(403);
  });

  test("CORS allows the configured frontend origin and rejects other browser origins", async () => {
    const allowed = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");
    expect(allowed.status).toBe(200);
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:5173");

    const denied = await request(app)
      .get("/api/health")
      .set("Origin", "https://untrusted.example");
    expect(denied.status).toBe(403);
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
