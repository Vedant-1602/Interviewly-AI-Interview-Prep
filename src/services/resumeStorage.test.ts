import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyResume,
  deleteUserResume,
  duplicateUserResume,
  exportBackupJson,
  fromParsedResume,
  getMayaBuilderResume,
  importBackupJson,
  loadMayaDemoResume,
  loadUserResumes,
  renameUserResume,
  resetMayaDemoResume,
  saveMayaDemoResume,
  toParsedResume,
  upsertUserResume,
} from './resumeStorage.ts';

function setupMockLocalStorage() {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, val: string) => {
      store.set(key, String(val));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
  return store;
}

test('resumeStorage CRUD operations preserve user data and keep Maya demo isolated', () => {
  setupMockLocalStorage();

  const created = createEmptyResume('Backend Developer Resume', 'technical');
  created.personalInfo.fullName = 'Alex Rivera';
  created.technicalSkills = ['Node.js', 'TypeScript', 'PostgreSQL'];
  upsertUserResume(created);

  const loaded = loadUserResumes();
  assert.equal(loaded.recoveredFromCorruption, false);
  assert.equal(loaded.resumes.length, 1);
  assert.equal(loaded.resumes[0].name, 'Backend Developer Resume');

  // Rename
  renameUserResume(created.id, 'Senior Backend Resume');
  assert.equal(loadUserResumes().resumes[0].name, 'Senior Backend Resume');

  // Duplicate
  const dup = duplicateUserResume(loadUserResumes().resumes[0]);
  assert.equal(loadUserResumes().resumes.length, 2);
  assert.notEqual(dup.id, created.id);

  // Maya demo remains separate and cannot overwrite user resumes
  const maya = loadMayaDemoResume();
  assert.equal(maya.isDemo, true);
  saveMayaDemoResume({ ...maya, summary: 'Edited demo summary' });
  assert.equal(loadUserResumes().resumes.length, 2);
  assert.equal(loadMayaDemoResume().summary, 'Edited demo summary');

  const resetMaya = resetMayaDemoResume();
  assert.equal(resetMaya.summary, getMayaBuilderResume().summary);

  // Delete
  deleteUserResume(dup.id);
  assert.equal(loadUserResumes().resumes.length, 1);
});

test('resumeStorage recovers safely from corrupted localStorage data', () => {
  const store = setupMockLocalStorage();
  store.set('ai_resume_builder_resumes_v1', '{broken json!!!');

  const result = loadUserResumes();
  assert.equal(result.recoveredFromCorruption, true);
  assert.deepEqual(result.resumes, []);
});

test('resumeStorage exports and imports JSON backup cleanly', () => {
  setupMockLocalStorage();

  const r1 = createEmptyResume('Cloud Engineer', 'modern');
  r1.personalInfo.fullName = 'Priya Nair';
  upsertUserResume(r1);

  const bundle = exportBackupJson();
  assert.equal(bundle.resumes.length, 1);

  // Wipe and re-import
  setupMockLocalStorage();
  assert.equal(loadUserResumes().resumes.length, 0);

  const imported = importBackupJson(JSON.stringify(bundle));
  assert.equal(imported.resumesImported, 1);
  assert.equal(loadUserResumes().resumes[0].personalInfo.fullName, 'Priya Nair');
});

test('toParsedResume and fromParsedResume convert cleanly without data loss', () => {
  const maya = getMayaBuilderResume();
  const parsed = toParsedResume(maya);
  assert.equal(parsed.candidateName, 'Maya Sharma');
  assert.ok(parsed.skills.includes('Python'));
  assert.equal(parsed.projects.length, 2);

  const rebuilt = fromParsedResume(parsed, 'ats');
  assert.equal(rebuilt.templateId, 'ats');
  assert.equal(rebuilt.personalInfo.fullName, 'Maya Sharma');
  assert.ok(rebuilt.technicalSkills.includes('Python'));
});
