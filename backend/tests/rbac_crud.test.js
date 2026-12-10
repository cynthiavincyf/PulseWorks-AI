import request from "supertest";
import app from "../app.js";
import User from "../models/User.js";
import { clearTestDB, startTestDB, stopTestDB } from "./dbHelper.js";

async function loginAs(email, password) {
  const agent = request.agent(app);
  const res = await agent.post("/api/auth/login").send({ email, password });
  expect(res.status).toBe(200);
  return agent;
}

describe("User, Team, Project, Task, Activity & RBAC APIs", () => {
  beforeAll(async () => {
    await startTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await stopTestDB();
  });

  test("End-to-end RBAC across Users, Teams, Projects, Tasks, Comments, and Activities", async () => {
    const pw = "Password123!";
    const admin = await User.create({
      name: "Admin One",
      email: "admin@pulseworks.dev",
      password: pw,
      role: "admin",
    });
    const manager = await User.create({
      name: "Manager One",
      email: "manager@pulseworks.dev",
      password: pw,
      role: "manager",
    });
    const emp1 = await User.create({
      name: "Emp One",
      email: "emp1@pulseworks.dev",
      password: pw,
      role: "employee",
    });
    const emp2 = await User.create({
      name: "Emp Two",
      email: "emp2@pulseworks.dev",
      password: pw,
      role: "employee",
    });

    const adminAgent = await loginAs(admin.email, pw);
    const managerAgent = await loginAs(manager.email, pw);
    const empAgent = await loginAs(emp1.email, pw);

    // 1. User Management: Admin lists paginated users; Employee gets 403
    const usersPage = await adminAgent.get("/api/users?page=1&limit=10");
    expect(usersPage.status).toBe(200);
    expect(usersPage.body.total).toBe(4);

    const empUsersForbidden = await empAgent.get("/api/users");
    expect(empUsersForbidden.status).toBe(403);

    // Admin toggles emp2 status off and back on
    const deactivate = await adminAgent
      .put(`/api/users/${emp2._id}/status`)
      .send({ isActive: false });
    expect(deactivate.status).toBe(200);
    expect(deactivate.body.isActive).toBe(false);

    const reactivate = await adminAgent
      .put(`/api/users/${emp2._id}/status`)
      .send({ isActive: true });
    expect(reactivate.status).toBe(200);
    expect(reactivate.body.isActive).toBe(true);

    // 2. Team Management: Create with leader, prevent duplicate member, add/remove
    const teamRes = await adminAgent.post("/api/teams").send({
      name: "Core Squad",
      description: "Main product team",
      leaderId: String(manager._id),
      memberIds: [String(manager._id), String(emp1._id)],
    });
    expect(teamRes.status).toBe(201);
    const teamId = teamRes.body._id;

    const dupMember = await adminAgent
      .post(`/api/teams/${teamId}/members`)
      .send({ userId: String(emp1._id) });
    expect(dupMember.status).toBe(409);

    const addMember = await adminAgent
      .post(`/api/teams/${teamId}/members`)
      .send({ userId: String(emp2._id) });
    expect(addMember.status).toBe(200);
    expect(addMember.body.members.length).toBe(3);

    const removeMember = await adminAgent.delete(`/api/teams/${teamId}/members/${emp2._id}`);
    expect(removeMember.status).toBe(200);
    expect(removeMember.body.members.length).toBe(2);

    // 3. Project Management: Manager creates project, Employee blocked from creating
    const empProjForbidden = await empAgent.post("/api/projects").send({
      name: "Blocked Project",
      startDate: "2026-12-01",
      endDate: "2026-12-30",
      managerId: String(manager._id),
    });
    expect(empProjForbidden.status).toBe(403);

    const projRes = await managerAgent.post("/api/projects").send({
      name: "PulseWorks Release",
      description: "v2 launch",
      startDate: "2026-12-01",
      endDate: "2026-12-30",
      status: "Active",
      managerId: String(manager._id),
      teamIds: [teamId],
    });
    expect(projRes.status).toBe(201);
    const projectId = projRes.body._id;

    // 4. Task Management: Manager creates task, Employee updates status to Completed, Admin deletes
    const empCreateTaskForbidden = await empAgent.post("/api/tasks").send({
      title: "Unauthorized Task",
      description: "Should fail",
      priority: "Low",
      dueDate: "2026-12-20",
    });
    expect(empCreateTaskForbidden.status).toBe(403);

    const taskRes = await managerAgent.post("/api/tasks").send({
      title: "Ship API Tests",
      description: "Cover Jest + Supertest",
      assignedTo: [String(emp1._id)],
      project: projectId,
      priority: "High",
      dueDate: "2026-12-20",
      status: "Pending",
    });
    expect(taskRes.status).toBe(201);
    const taskId = taskRes.body._id;

    const empUpdate = await empAgent
      .put(`/api/tasks/${taskId}`)
      .send({ status: "In Review" });
    expect(empUpdate.status).toBe(200);
    expect(empUpdate.body.status).toBe("In Review");

    const empComplete = await empAgent
      .put(`/api/tasks/${taskId}`)
      .send({ status: "Completed" });
    expect(empComplete.status).toBe(200);

    // Check project progress updated to 100%
    const projDetails = await empAgent.get(`/api/projects/${projectId}`);
    expect(projDetails.status).toBe(200);
    expect(projDetails.body.progress).toBe(100);

    // Comment on task + check notification/activity records
    const commentRes = await empAgent
      .post(`/api/tasks/${taskId}/comments`)
      .send({ text: "All tests passing!" });
    expect(commentRes.status).toBe(201);
    expect(commentRes.body.comments.length).toBe(1);

    const notifRes = await empAgent.get("/api/notifications");
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.notifications.length).toBeGreaterThan(0);

    const actRes = await adminAgent.get("/api/activities");
    expect(actRes.status).toBe(200);
    expect(actRes.body.length).toBeGreaterThan(0);

    // Dashboard summary
    const dashRes = await adminAgent.get("/api/dashboard");
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.projects.total).toBe(1);
    expect(dashRes.body.tasks.byStatus.Completed).toBe(1);

    // Only Admin can delete tasks
    const mgrDeleteForbidden = await managerAgent.delete(`/api/tasks/${taskId}`);
    expect(mgrDeleteForbidden.status).toBe(403);

    const empDeleteForbidden = await empAgent.delete(`/api/tasks/${taskId}`);
    expect(empDeleteForbidden.status).toBe(403);

    const adminDelete = await adminAgent.delete(`/api/tasks/${taskId}`);
    expect(adminDelete.status).toBe(200);
  });
});
