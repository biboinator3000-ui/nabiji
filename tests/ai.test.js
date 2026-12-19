import { test } from "node:test";
import assert from "node:assert/strict";
import { plan } from "../backend/ai.js";
test("Missing credentials disable AI", async () => {
  delete process.env.GEMINI_API_KEY;
  assert.equal(await plan("study", "English"), null);
});
test("Server sends only task context and accepts a checklist", async (t) => {
  process.env.GEMINI_API_KEY = "mock";
  process.env.GEMINI_MODEL = "test-model";
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.ok(url.endsWith("/test-model:generateContent"));
    assert.equal(options.headers["x-goog-api-key"], "mock");
    assert.deepEqual(
      JSON.parse(JSON.parse(options.body).contents[0].parts[0].text),
      { title: "study", subject: "English" },
    );
    return Response.json({
      candidates: [
        { content: { parts: [{ text: '["read","write","review"]' }] } },
      ],
    });
  });
  const items = await plan("study", "English");
  assert.equal(items.length, 3);
  assert.ok(items.every((item) => item.done === false));
});
test("Malformed AI output cannot be saved as a plan", async (t) => {
  process.env.GEMINI_API_KEY = "mock";
  process.env.GEMINI_MODEL = "test-model";
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      candidates: [{ content: { parts: [{ text: '["only one"]' }] } }],
    }),
  );
  await assert.rejects(plan("study", "English"));
});
