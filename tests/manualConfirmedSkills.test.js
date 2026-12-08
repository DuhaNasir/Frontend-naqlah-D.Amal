import assert from "node:assert/strict";
import test from "node:test";
import { addConfirmedSkill, removeConfirmedSkill } from "../src/shared/api/studentSkills.js";
import { ApiError } from "../src/shared/api/apiClient.js";

test("manual confirmed-skill addition sends trimmed input and returns the canonical server skill", async () => {
  const signal = new AbortController().signal;
  const request = async (path, options) => {
    assert.equal(path, "/api/student-skills/confirmed");
    assert.equal(options.method, "POST");
    assert.deepEqual(options.body, { skill_name: "Docker" });
    assert.equal(options.signal, signal);
    return { data: { skill_id: 5, skill_name: "docker", category: "Technical", state: "confirmed" } };
  };
  assert.deepEqual(await addConfirmedSkill(request, " Docker ", signal), {
    id: "5", name: "docker", state: "confirmed",
  });
});

test("manual skill addition rejects empty input and malformed server responses", async () => {
  await assert.rejects(addConfirmedSkill(async () => assert.fail("request must not run"), "  "), {
    code: "validation", fields: ["skill_name"],
  });
  await assert.rejects(addConfirmedSkill(async () => ({ data: { skill_id: 5, skill_name: "Docker", state: "pending" } }), "Docker"), {
    code: "response",
  });
  await assert.rejects(addConfirmedSkill(async () => { throw new ApiError("network"); }, "Docker"), { code: "network" });
});

test("manual confirmed-skill removal uses the global skill ID and requires success", async () => {
  const signal = new AbortController().signal;
  await removeConfirmedSkill(async (path, options) => {
    assert.equal(path, "/api/student-skills/confirmed/5");
    assert.deepEqual(options, { method: "DELETE", signal });
    return { success: true };
  }, 5, signal);
  await assert.rejects(removeConfirmedSkill(async () => assert.fail("invalid ID must not request"), "candidate-5"), {
    code: "validation", fields: ["skill_id"],
  });
  await assert.rejects(removeConfirmedSkill(async () => ({ success: false }), 5), { code: "response" });
  await assert.rejects(removeConfirmedSkill(async () => { throw new ApiError("http", 500); }, 5), { code: "http", status: 500 });
});
