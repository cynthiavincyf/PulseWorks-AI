import { jest } from "@jest/globals";
import request from "supertest";
import User from "../models/User.js";
import { clearTestDB, startTestDB, stopTestDB } from "./dbHelper.js";

const destroyCloudinaryImage = jest.fn().mockResolvedValue({ result: "ok" });

jest.unstable_mockModule("../config/CloudinaryConfig.js", () => ({
  default: { uploader: { destroy: destroyCloudinaryImage } },
}));

const { default: app } = await import("../app.js");

async function login(email, password) {
  const agent = request.agent(app);
  const response = await agent.post("/api/auth/login").send({ email, password });
  expect(response.status).toBe(200);
  return agent;
}

describe("Admin user CRUD API", () => {
  let adminAgent;
  let employeeAgent;
  let admin;
  let employee;

  beforeAll(async () => {
    await startTestDB();
  });

  beforeEach(async () => {
    const password = "Password123!";
    admin = await User.create({
      name: "Admin User",
      email: "admin-crud@pulseworks.dev",
      password,
      role: "admin",
    });
    employee = await User.create({
      name: "Employee User",
      email: "employee-crud@pulseworks.dev",
      password,
    });
    adminAgent = await login(admin.email, password);
    employeeAgent = await login(employee.email, password);
    destroyCloudinaryImage.mockClear();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await stopTestDB();
  });

  test("requires authentication and restricts user listing to admins", async () => {
    const unauthenticated = await request(app).get("/api/users");
    expect(unauthenticated.status).toBe(401);

    const forbidden = await employeeAgent.get("/api/users");
    expect(forbidden.status).toBe(403);

    const list = await adminAgent.get("/api/users?page=1&limit=10");
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(2);

    const user = await adminAgent.get(`/api/users/${employee._id}`);
    expect(user.status).toBe(200);

    const anotherUser = await employeeAgent.get(`/api/users/${admin._id}`);
    expect(anotherUser.status).toBe(403);
  });

  test("validates admin-created users and rejects duplicate email addresses", async () => {
    const invalid = await adminAgent.post("/api/users").send({
      email: "missing-name@pulseworks.dev",
      password: "Password123!",
    });
    expect(invalid.status).toBe(400);

    const created = await adminAgent.post("/api/users").send({
      name: "New Manager",
      email: "new-manager@pulseworks.dev",
      password: "Password123!",
      role: "manager",
    });
    expect(created.status).toBe(201);
    expect(created.body.role).toBe("manager");
    expect(created.body.password).toBeUndefined();

    const duplicate = await adminAgent.post("/api/users").send({
      name: "Duplicate Manager",
      email: "new-manager@pulseworks.dev",
      password: "Password123!",
    });
    expect(duplicate.status).toBe(409);
  });

  test("allows admin updates and deletes while mocking Cloudinary cleanup", async () => {
    employee.profileImage = {
      url: "https://images.example/profile.png",
      publicId: "pulseworks/test-profile",
    };
    await employee.save();

    const forbiddenUpdate = await employeeAgent
      .put(`/api/users/${admin._id}`)
      .send({ name: "Changed Admin" });
    expect(forbiddenUpdate.status).toBe(403);

    const updated = await adminAgent.put(`/api/users/${employee._id}`).send({
      name: "Updated Employee",
      role: "manager",
    });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe("Updated Employee");
    expect(updated.body.role).toBe("manager");
    expect(updated.body.password).toBeUndefined();

    const deleted = await adminAgent.delete(`/api/users/${employee._id}`);
    expect(deleted.status).toBe(200);
    expect(deleted.body.message).toBe("User deleted");
    expect(destroyCloudinaryImage).toHaveBeenCalledWith("pulseworks/test-profile", {
      resource_type: "image",
    });
  });
});
