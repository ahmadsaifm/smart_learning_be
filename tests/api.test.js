const test = require("node:test");
const assert = require("node:assert/strict");
const prisma = require("../src/prisma/client");
const app = require("../src/app");

let server;
let base;
let adminToken;
let principalToken;
let budiToken;
let sitiToken;
let studentToken;
const startedAt = new Date();
const createdApprovalIds = [];
let pendingAssignmentId = null;

async function request(method, path, token, body) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  let json = null;
  try {
    json = await res.json();
  } catch {}

  return { status: res.status, data: json?.data, message: json?.message };
}

async function login(email, password) {
  return request("POST", "/auth/login", null, { email, password });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  base = `http://127.0.0.1:${port}`;

  const admin = await login("admin@smartschool.local", "Admin#SmartSchool2026");
  assert.equal(admin.status, 200);
  adminToken = admin.data.token;
  const principal = await login(
    "kepala.sekolah@smartschool.local",
    "Demo123!",
  );
  assert.equal(principal.status, 200);
  principalToken = principal.data.token;
  budiToken = (await login("guru.matematika@smartschool.local", "Demo123!")).data.token;
  sitiToken = (await login("guru.fisika@smartschool.local", "Demo123!")).data.token;
  studentToken = (await login("siswa1@smartschool.local", "Demo123!")).data.token;

  assert.ok(adminToken && principalToken && budiToken && sitiToken && studentToken);
});

test.after(async () => {
  if (createdApprovalIds.length > 0) {
    await prisma.notification.deleteMany({
      where: { message: { contains: "TEST-" } },
    });
    await prisma.auditLog.deleteMany({
      where: {
        entity: "ApprovalRequest",
        entityId: { in: createdApprovalIds },
      },
    });
    await prisma.approvalRequest.deleteMany({
      where: { id: { in: createdApprovalIds } },
    });
  }

  if (pendingAssignmentId) {
    await prisma.assignment.deleteMany({ where: { id: pendingAssignmentId } });
  }

  await prisma.auditLog.deleteMany({
    where: { entity: "assignments", createdAt: { gte: startedAt } },
  });

  await prisma.$disconnect();
  await new Promise((resolve) => server.close(resolve));
});

test("auth: login salah 401, route terlindungi tanpa token 401", async () => {
  const wrong = await login("admin@smartschool.local", "salah-password");
  assert.equal(wrong.status, 401);

  const noToken = await request("GET", "/materials");
  assert.equal(noToken.status, 401);
});

test("validasi pengguna: email dan password lemah ditolak", async () => {
  const badEmail = await request("POST", "/users", adminToken, {
    name: "Test CI",
    email: "bukan-email",
    password: "Password1",
    role: "teacher",
  });
  assert.equal(badEmail.status, 400);

  const weakPassword = await request("POST", "/users", adminToken, {
    name: "Test CI",
    email: "test-ci@example.com",
    password: "123",
    role: "teacher",
  });
  assert.equal(weakPassword.status, 400);
});

test("e-learning: membuat, menampilkan, dan menghapus tugas", async () => {
  const teachings = await request("GET", "/teachings", adminToken);
  assert.equal(teachings.status, 200);
  const teachingId = teachings.data[0]?.id;
  assert.ok(teachingId);

  const created = await request("POST", "/assignments", adminToken, {
    teachingId,
    title: "TEST-Tugas CI",
    description: "Uji otomatis",
    type: "file",
    deadline: new Date(Date.now() + 86400000).toISOString(),
  });

  assert.equal(created.status, 201);
  pendingAssignmentId = created.data.id;

  const list = await request("GET", "/assignments", adminToken);
  assert.equal(list.status, 200);
  assert.ok(list.data.some((item) => item.id === pendingAssignmentId));

  const removed = await request(
    "DELETE",
    `/assignments/${pendingAssignmentId}`,
    adminToken,
  );
  assert.equal(removed.status, 200);
  pendingAssignmentId = null;
});

test("absensi: teachingId wajib dan siswa ditolak", async () => {
  const missing = await request("GET", "/attendances", adminToken);
  assert.equal(missing.status, 400);

  const teachings = await request("GET", "/teachings", adminToken);
  const teachingId = teachings.data[0].id;

  const list = await request(
    "GET",
    `/attendances?teachingId=${teachingId}`,
    adminToken,
  );
  assert.equal(list.status, 200);
  assert.ok(Array.isArray(list.data));

  const forbidden = await request(
    "GET",
    `/attendances?teachingId=${teachingId}`,
    studentToken,
  );
  assert.equal(forbidden.status, 403);
});

test("monitoring: rekap absensi kelas per bulan", async () => {
  const classes = await request("GET", "/classes", adminToken);
  assert.equal(classes.status, 200);
  const classId = classes.data[0]?.id;
  assert.ok(classId);

  const invalid = await request(
    "GET",
    `/monitoring/attendance?classId=${classId}&month=2026-13`,
    adminToken,
  );
  assert.equal(invalid.status, 400);

  const valid = await request(
    "GET",
    `/monitoring/attendance?classId=${classId}&month=2026-12`,
    adminToken,
  );
  assert.equal(valid.status, 200);
  assert.equal(valid.data.month, "2026-12");
  assert.ok(Array.isArray(valid.data.students));

  const homeroomClass = classes.data.find(
    (item) => item.name === "XI IPS 1 (Demo)",
  );

  if (homeroomClass) {
    const waliView = await request(
      "GET",
      `/monitoring/attendance?classId=${homeroomClass.id}&month=2026-12`,
      sitiToken,
    );
    assert.equal(waliView.status, 200);
  }
});

test("kepala sekolah: akses khusus dan pengelolaan jabatan", async () => {
  const overview = await request("GET", "/monitoring/overview", principalToken);
  assert.equal(overview.status, 200);

  const users = await request("GET", "/users", principalToken);
  assert.equal(users.status, 200);

  const staff = await request("GET", "/staff-assignments", principalToken);
  assert.equal(staff.status, 200);

  const teacherStaff = await request("GET", "/staff-assignments", budiToken);
  assert.equal(teacherStaff.status, 403);
});

test("approval: alur dua tahap, notifikasi, dan audit log", async () => {
  const title = `TEST-Approval CI ${Date.now()}`;

  const created = await request("POST", "/approvals", sitiToken, {
    type: "class_activity",
    title,
    description: "Uji otomatis approval",
  });

  assert.equal(created.status, 201);
  createdApprovalIds.push(created.data.id);
  assert.equal(created.data.steps.length, 2);
  assert.equal(created.data.status, "pending");

  const wrongStage = await request(
    "PATCH",
    `/approvals/${created.data.id}/decide`,
    sitiToken,
    { decision: "approved" },
  );
  assert.equal(wrongStage.status, 403);

  const stage1 = await request(
    "PATCH",
    `/approvals/${created.data.id}/decide`,
    budiToken,
    { decision: "approved", note: "Disetujui kesiswaan" },
  );
  assert.equal(stage1.status, 200);
  assert.equal(stage1.data.status, "pending");

  const rejectWithoutNote = await request(
    "PATCH",
    `/approvals/${created.data.id}/decide`,
    principalToken,
    { decision: "rejected" },
  );
  assert.equal(rejectWithoutNote.status, 400);

  const stage2 = await request(
    "PATCH",
    `/approvals/${created.data.id}/decide`,
    principalToken,
    { decision: "approved", note: "Disetujui kepala sekolah" },
  );
  assert.equal(stage2.status, 200);
  assert.equal(stage2.data.status, "approved");

  const decidedAgain = await request(
    "PATCH",
    `/approvals/${created.data.id}/decide`,
    principalToken,
    { decision: "approved" },
  );
  assert.equal(decidedAgain.status, 400);

  await sleep(200);

  const notifications = await request("GET", "/notifications", sitiToken);
  assert.equal(notifications.status, 200);
  assert.ok(notifications.data.some((item) => item.message.includes(title)));

  const audit = await request("GET", "/audit-logs?limit=50", adminToken);
  assert.equal(audit.status, 200);
  assert.ok(
    audit.data.some(
      (row) =>
        row.entity === "ApprovalRequest" &&
        row.entityId === created.data.id &&
        row.action === "approve",
    ),
  );
});
