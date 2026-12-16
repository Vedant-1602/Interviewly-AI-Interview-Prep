import test from 'node:test';
import assert from 'node:assert/strict';
import { extractResumeFromRawText } from './resumeParser';

test('extractResumeFromRawText parses pasted candidate resume successfully', () => {
  const sampleResume = `
Jane Doe
jane.doe@example.com
San Francisco, CA

SUMMARY
Senior full-stack engineer with 4 years of experience building distributed systems in TypeScript, Node.js, and React. Passionate about API latency and developer ergonomics.

TECHNICAL SKILLS
Languages & Frameworks: TypeScript, JavaScript, Python, React, Next.js, Node.js, Express, PostgreSQL, Redis, Docker, AWS

PROJECTS
High-Throughput Analytics Dashboard - React, TypeScript, Node.js
Architected a real-time analytics streaming engine that reduced p99 query latency by 40%. Implemented Redis caching layers and WebSocket feeds.

Distributed Job Scheduler - Python, Redis, Docker
Built an asynchronous task runner handling 2M jobs per day with zero data loss using dead-letter queues.

EXPERIENCE
Software Engineer - Acme Corp (2022 - Present)
- Scaled microservices to 10k RPS.
- Mentored junior engineers and led code reviews.

EDUCATION
B.S. in Computer Science - University of California, Berkeley (2022)
  `;

  const parsed = extractResumeFromRawText(sampleResume, 'pasted-resume.txt');

  assert.equal(parsed.candidateName, 'Jane Doe');
  assert.equal(parsed.email, 'jane.doe@example.com');
  assert.ok(parsed.skills.includes('TypeScript'));
  assert.ok(parsed.skills.includes('React'));
  assert.ok(parsed.skills.includes('Node.js'));
  assert.ok(parsed.skills.includes('Python'));
  assert.ok(parsed.skills.includes('PostgreSQL'));
  assert.ok(parsed.projects.length >= 2);
  assert.equal(parsed.projects[0].name, 'High-Throughput Analytics Dashboard');
  assert.ok(parsed.summary.length > 20);
});

test('extractResumeFromRawText handles empty or minimal input safely without crashing', () => {
  const empty = extractResumeFromRawText('');
  assert.ok(empty.skills.length > 0);
  assert.equal(empty.candidateName, 'Candidate');

  const minimal = extractResumeFromRawText('Alex Smith\nSoftware Developer skilled in React and Go');
  assert.equal(minimal.candidateName, 'Alex Smith');
  assert.ok(minimal.skills.includes('React'));
});
