import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './app.ts';
import { extractJsonFromText } from './services/gemini.service.ts';
import { serializeResumeForPrompt } from './validators/ai.validators.ts';

async function startTestServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

test('extractJsonFromText parses raw JSON, fenced markdown JSON, and surrounding prose', () => {
  assert.deepEqual(extractJsonFromText('{"a": 1}'), { a: 1 });
  assert.deepEqual(extractJsonFromText('```json\n{"ok": true}\n```'), { ok: true });
  assert.deepEqual(extractJsonFromText('Here is output: [1, 2, 3] thanks.'), [1, 2, 3]);
  assert.equal(extractJsonFromText('not json at all'), null);
});

test('serializeResumeForPrompt safely bounds and extracts resume fields', () => {
  const serialized = serializeResumeForPrompt({
    personalInfo: { fullName: 'Maya\0 Sharma', headline: 'Python Developer' },
    technicalSkills: ['Python', 'Flask'],
    experience: [{ role: 'Tutor', company: 'Lab', highlights: ['Helped students'] }],
  });
  const parsed = JSON.parse(serialized);
  assert.equal(parsed.name, 'Maya Sharma');
  assert.deepEqual(parsed.technicalSkills, ['Python', 'Flask']);
});

test('API health, validation errors, and 404 handling work as expected', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(typeof health.aiConfigured, 'boolean');

    // 2. Validation error on missing resume payload
    const badSummary = await fetch(`${baseUrl}/api/ai/summary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(badSummary.status, 400);
    const badSummaryJson = await badSummary.json();
    assert.equal(badSummaryJson.code, 'VALIDATION_ERROR');

    // 3. Validation error on empty job description
    const badMatch = await fetch(`${baseUrl}/api/ai/job-match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resume: { personalInfo: { fullName: 'Maya' } }, jobDescription: '   ' }),
    });
    assert.equal(badMatch.status, 400);

    // 4. Validation error on missing cover letter fields
    const badCover = await fetch(`${baseUrl}/api/ai/cover-letter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resume: { personalInfo: { fullName: 'Maya' } }, jobTitle: 'Dev' }),
    });
    assert.equal(badCover.status, 400);

    // 5. Unknown API route returns 404 JSON
    const missingRes = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(missingRes.status, 404);
    const missingJson = await missingRes.json();
    assert.equal(missingJson.code, 'NOT_FOUND');

    // 6. When AI key is not configured, /api/ai/* returns 503 (never fake AI data)
    if (!health.aiConfigured) {
      const noKeyRes = await fetch(`${baseUrl}/api/ai/grammar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'I builded web apps.' }),
      });
      assert.equal(noKeyRes.status, 503);
      const noKeyJson = await noKeyRes.json();
      assert.equal(noKeyJson.code, 'AI_NOT_CONFIGURED');
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
