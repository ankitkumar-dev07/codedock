"use strict";
import test from "node:test";
import assert from "node:assert";
import { app } from "./app.js";
import { ask } from "./ai.js";
test("health, auth guard, validation", async () => {
  process.env.JWT_SECRET = "test";
  const s = app.listen(0);
  const url = `http://localhost:${s.address().port}/api/v1`;
  assert.equal((await fetch(`${url}/health`)).status, 200);
  assert.equal((await fetch(`${url}/projects`)).status, 401);
  const bad = await fetch(`${url}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(bad.status, 400);
  s.close();
});
test("unconfigured AI fails clearly", async () => {
  delete process.env.AI_BASE_URL;
  await assert.rejects(ask("explain", "", "a", ""), /not configured/);
});
