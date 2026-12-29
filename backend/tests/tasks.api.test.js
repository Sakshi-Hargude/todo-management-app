
const request = require("supertest");
const { expect } = require("chai");
const app = require("../server");
const pool = require("../config/db");

describe("Todo Tasks API Tests", function () {

  // Store IDs of records created by our tests
  const createdTaskIds = [];

  // Helper function to create test tasks for PATCH tests
  async function createTestTask() {
    const response = await request(app)
      .post("/api/tasks")
      .send({
        title: `PATCH Test ${Date.now()} ${Math.random()}`,
        description: "Testing PATCH API",
        priority: "medium"
      });

    if (response.status === 201 && response.body.id) {
      createdTaskIds.push(response.body.id);
    }

    expect(response.status).to.equal(201);
    return response.body.id;
  }

  // GET API
  it("GET /api/tasks should return status 200", async function () {
    const response = await request(app).get("/api/tasks");

    expect(response.status).to.equal(200);
    expect(response.body).to.be.an("array");
  });

  // POST API - Create task
  it("POST /api/tasks should create a new task", async function () {
    const uniqueTitle = `API Test Task ${Date.now()}`;

    const response = await request(app)
      .post("/api/tasks")
      .send({
        title: uniqueTitle,
        description: "Learning API testing",
        priority: "high"
      });

    if (response.status === 201 && response.body.id) {
      createdTaskIds.push(response.body.id);
    }

    expect(response.status).to.equal(201);
    expect(response.body.title).to.equal(uniqueTitle);
    expect(response.body.priority).to.equal("high");
  });

  // POST negative tests
  it("POST should reject a missing title", async function () {
    const response = await request(app)
      .post("/api/tasks")
      .send({ priority: "high" });

    expect(response.status).to.equal(400);
  });

  it("POST should reject an empty title", async function () {
    const response = await request(app)
      .post("/api/tasks")
      .send({ title: "", priority: "high" });

    expect(response.status).to.equal(400);
  });

  it("POST should reject an invalid priority", async function () {
    const response = await request(app)
      .post("/api/tasks")
      .send({
        title: "Invalid priority test",
        priority: "urgent"
      });

    expect(response.status).to.equal(400);
  });

  // =================================
  // PATCH API TESTING
  // =================================

  // 1. Update task title
  it("PATCH should update an existing task title", async function () {
    const id = await createTestTask();

    const response = await request(app)
      .patch(`/api/tasks/${id}`)
      .send({ title: "Updated task title" });

    expect(response.status).to.equal(200);
    expect(response.body.title).to.equal("Updated task title");
  });

  // 2. Update task priority
  it("PATCH should update task priority", async function () {
    const id = await createTestTask();

    const response = await request(app)
      .patch(`/api/tasks/${id}`)
      .send({ priority: "high" });

    expect(response.status).to.equal(200);
    expect(response.body.priority).to.equal("high");
  });

  // 3. Mark task as completed
  it("PATCH should mark a task as completed", async function () {
    const id = await createTestTask();

    const response = await request(app)
      .patch(`/api/tasks/${id}`)
      .send({ is_completed: true });

    expect(response.status).to.equal(200);
    expect(response.body.is_completed).to.be.oneOf([1, true]);
  });

  // 4. Reject invalid priority
  it("PATCH should reject an invalid priority", async function () {
    const id = await createTestTask();

    const response = await request(app)
      .patch(`/api/tasks/${id}`)
      .send({ priority: "urgent" });

    expect(response.status).to.equal(400);
  });

  // 5. Reject empty title
  it("PATCH should reject an empty title", async function () {
    const id = await createTestTask();

    const response = await request(app)
      .patch(`/api/tasks/${id}`)
      .send({ title: "" });

    expect(response.status).to.equal(400);
  });

  // 6. Reject nonexistent task ID
  it("PATCH should return 404 for a nonexistent task", async function () {
    const [rows] = await pool.execute(
      "SELECT COALESCE(MAX(id), 0) + 1000 AS missingId FROM tasks"
    );

    const missingId = rows[0].missingId;

    const response = await request(app)
      .patch(`/api/tasks/${missingId}`)
      .send({ title: "Updated task" });

    expect(response.status).to.equal(404);
  });

  // 7. Reject empty update request
  it("PATCH should reject an empty update request", async function () {
    const id = await createTestTask();

    const response = await request(app)
      .patch(`/api/tasks/${id}`)
      .send({});

    expect(response.status).to.equal(400);
  });

  // =================================
  // AUTOMATIC DATABASE CLEANUP
  // =================================

  after(async function () {
    try {
      for (const id of createdTaskIds) {
        await pool.execute(
          "DELETE FROM tasks WHERE id = ?",
          [id]
        );
      }
    } finally {
      await pool.end();
    }
  });

  // DELETE API - Delete an existing task
it("DELETE should delete an existing task", async function () {

  const taskId = await createTestTask();

  const response = await request(app)
    .delete(`/api/tasks/${taskId}`);

  expect(response.status).to.equal(204);

});
// HEALTH API
it("GET /api/health should confirm backend and database connection", async function () {

  const response = await request(app)
    .get("/api/health");

  expect(response.status).to.equal(200);
  expect(response.body.status).to.equal("ok");
  expect(response.body.database).to.equal("connected");

});

// EDGE CASE - Maximum allowed title length
it("POST should accept a title with 255 characters", async function () {

  const title = "A".repeat(255);

  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: title,
      priority: "medium"
    });

  expect(response.status).to.equal(201);
  expect(response.body.title.length).to.equal(255);

  createdTaskIds.push(response.body.id);
});


// NEGATIVE TEST - Title exceeds maximum length
it("POST should reject a title with 256 characters", async function () {

  const title = "A".repeat(256);

  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: title,
      priority: "medium"
    });

  expect(response.status).to.equal(400);
});
// NEGATIVE TEST - Title containing only spaces
it("POST should reject a title containing only spaces", async function () {

  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: "        ",
      priority: "medium"
    });

  expect(response.status).to.equal(400);

});
// NEGATIVE TEST - Number instead of title text
it("POST should reject a numeric title", async function () {

  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: 12345,
      priority: "medium"
    });

  expect(response.status).to.equal(400);

});
// NEGATIVE TEST - Numeric priority
it("POST should reject a numeric priority", async function () {

  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: "Testing numeric priority",
      priority: 123
    });

  expect(response.status).to.equal(400);

});
// NEGATIVE TEST - Invalid due date
it("POST should reject an invalid due date", async function () {

  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: "Invalid date testing",
      priority: "medium",
      due_date: "not-a-date"
    });

  expect(response.status).to.equal(400);

});
// DELETE API - Verify task is deleted
it("DELETE should return 404 when task is already deleted", async function () {

  const taskId = await createTestTask();

  await request(app)
    .delete(`/api/tasks/${taskId}`);

  const response = await request(app)
    .delete(`/api/tasks/${taskId}`);

  expect(response.status).to.equal(404);

});
// NEGATIVE TEST - Invalid calendar date
it("POST should reject an impossible calendar date", async function () {

  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: "Calendar date testing",
      priority: "medium",
      due_date: "2026-02-30"
    });

  expect(response.status).to.equal(400);

});

// POSITIVE TEST - Valid due date
it("POST should accept a valid due date", async function () {

  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: "Valid date testing",
      priority: "medium",
      due_date: "2026-12-25"
    });

  expect(response.status).to.equal(201);
  expect(response.body.due_date).to.equal("2026-12-25");

  createdTaskIds.push(response.body.id);

});
// NEGATIVE TEST - PATCH invalid due date
it("PATCH should reject an invalid due date", async function () {

  const taskId = await createTestTask();

  const response = await request(app)
    .patch(`/api/tasks/${taskId}`)
    .send({
      due_date: "2026-02-30"
    });

  expect(response.status).to.equal(400);

});
// POSITIVE TEST - PATCH valid due date
it("PATCH should accept a valid due date", async function () {
  const taskId = await createTestTask();

  const response = await request(app)
    .patch(`/api/tasks/${taskId}`)
    .send({ due_date: "2026-12-25" });

  expect(response.status).to.equal(200);
  expect(response.body.due_date).to.equal("2026-12-25");
});
// SECURITY TEST - SQL Injection
it("POST should treat SQL injection input as normal text", async function () {
  const injectionText = "' OR '1'='1";

  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: injectionText,
      priority: "medium"
    });

  expect(response.status).to.equal(201);
  expect(response.body.title).to.equal(injectionText);

  // Track this test record for automatic cleanup
  createdTaskIds.push(response.body.id);
});
// SECURITY TEST - SQL Injection through PATCH
it("PATCH should treat SQL injection input as normal text", async function () {
  const taskId = await createTestTask();
  const injectionText = "' OR '1'='1";

  const response = await request(app)
    .patch(`/api/tasks/${taskId}`)
    .send({ title: injectionText });

  expect(response.status).to.equal(200);
  expect(response.body.title).to.equal(injectionText);
});
// SECURITY TEST - SQL Injection through task ID
it("PATCH should reject an SQL injection payload in the task ID", async function () {
  const maliciousId = "not-a-number' OR '1'='1";

  const response = await request(app)
    .patch(`/api/tasks/${encodeURIComponent(maliciousId)}`)
    .send({ title: "Security test" });

  expect(response.status).to.equal(404);
});
// SECURITY TEST - XSS through POST
it("POST should treat script input as normal text", async function () {
  const xssText = '<script>alert("XSS")</script>';

  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: xssText,
      priority: "medium"
    });

  expect(response.status).to.equal(201);
  expect(response.body.title).to.equal(xssText);

  // Track for automatic cleanup
  createdTaskIds.push(response.body.id);
});
// SECURITY TEST - CORS allowed origin
it("CORS should allow the trusted frontend origin", async function () {
  const response = await request(app)
    .options("/api/tasks")
    .set("Origin", "http://localhost:5173")
    .set("Access-Control-Request-Method", "GET");

  expect(response.headers["access-control-allow-origin"])
    .to.equal("http://localhost:5173");
});
// SECURITY TEST - CORS untrusted origin
it("CORS should not allow an untrusted origin", async function () {
  const response = await request(app)
    .options("/api/tasks")
    .set("Origin", "http://example.com")
    .set("Access-Control-Request-Method", "GET");

  expect(response.headers["access-control-allow-origin"])
    .to.be.undefined;
});
// DELETE API - Nonexistent task
it("DELETE should return 404 for a nonexistent task", async function () {

  const response = await request(app)
    .delete("/api/tasks/999999999");

  expect(response.status).to.equal(404);

});


// REGRESSION TEST - Invalid completion value
it("POST should reject an invalid completion value", async function () {
  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: "Invalid completion automation test",
      priority: "medium",
      is_completed: "wrong"
    });

  expect(response.status).to.equal(400);
});

it("POST should save is_completed as 1 when true", async function () {
  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: "Automated Completed Test",
      is_completed: true
    });

  expect(response.status).to.equal(201);
  expect(response.body.is_completed).to.equal(1);
  createdTaskIds.push(response.body.id);
});

it("POST should save is_completed as 0 when false", async function () {
  const response = await request(app)
    .post("/api/tasks")
    .send({
      title: "Automated Incomplete Test",
      is_completed: false
    });

  expect(response.status).to.equal(201);
  expect(response.body.is_completed).to.equal(0);
  createdTaskIds.push(response.body.id);
});
});
