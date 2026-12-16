import {
  InterviewSession,
  ParsedResume,
  UserStats,
} from '../types/interview';

const STORAGE_KEYS = {
  SESSIONS: 'interviewly_sessions_v1',
  ACTIVE_SESSION: 'interviewly_active_session_v1',
  USER_STATS: 'interviewly_user_stats_v1',
  RESUME: 'interviewly_resume_v1',
  THEME: 'interviewly_theme_v1',
  SETTINGS: 'interviewly_settings_v1',
};

export const INITIAL_USER_STATS: UserStats = {
  completedInterviews: 0,
  averageScore: 0,
  streakDays: 1,
  lastPracticedDate: null,
  totalQuestionsAnswered: 0,
  categoryMastery: {
    technical: 0,
    behavioral: 0,
    communication: 0,
    problemSolving: 0,
    starMethod: 0,
  },
};

export function loadUserStats(): UserStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_STATS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load user stats', e);
  }
  return INITIAL_USER_STATS;
}

export function saveUserStats(stats: UserStats): void {
  try {
    localStorage.setItem(STORAGE_KEYS.USER_STATS, JSON.stringify(stats));
  } catch (e) {
    console.error('Failed to save user stats', e);
  }
}

export function loadSavedSessions(): InterviewSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Failed to load sessions', e);
  }
  return [];
}

export function saveSessionToStorage(session: InterviewSession): void {
  try {
    const sessions = loadSavedSessions();
    const existingIndex = sessions.findIndex((s) => s.id === session.id);
    if (existingIndex >= 0) {
      sessions[existingIndex] = session;
    } else {
      sessions.unshift(session);
    }
    localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));

    // Also sync to server in background
    fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(session),
    }).catch(() => {});
  } catch (e) {
    console.error('Failed to save session', e);
  }
}

export function deleteSessionFromStorage(id: string): void {
  try {
    const sessions = loadSavedSessions().filter((s) => s.id !== id);
    localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
    fetch(`/api/sessions/${id}`, { method: 'DELETE' }).catch(() => {});
  } catch (e) {
    console.error('Failed to delete session', e);
  }
}

export function clearAllSessionsFromStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.SESSIONS);
    fetch('/api/sessions', { method: 'DELETE' }).catch(() => {});
  } catch (e) {
    console.error('Failed to clear sessions', e);
  }
}

export function loadActiveSession(): InterviewSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load active session', e);
  }
  return null;
}

export function saveActiveSession(session: InterviewSession | null): void {
  try {
    if (session) {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(session));
    } else {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
    }
  } catch (e) {
    console.error('Failed to save active session', e);
  }
}

export function loadResume(): ParsedResume | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RESUME);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load resume', e);
  }
  return null;
}

export function saveResume(resume: ParsedResume | null): void {
  try {
    if (resume) {
      localStorage.setItem(STORAGE_KEYS.RESUME, JSON.stringify(resume));
    } else {
      localStorage.removeItem(STORAGE_KEYS.RESUME);
    }
  } catch (e) {
    console.error('Failed to save resume', e);
  }
}

// Maya demo persona matching the presentation deck story
export function getMayaProfile() {
  return {
    id: 'user-maya',
    name: 'Maya',
    email: 'maya@example.com',
    targetRole: 'Python Developer',
    experienceLevel: 'Fresher' as const,
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    joinedAt: '2026-10-22',
  };
}

export function getMayaResume(): ParsedResume {
  return {
    id: 'resume-maya-1',
    fileName: 'Maya_Python_Developer_Resume.pdf',
    uploadedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    candidateName: 'Maya Sharma',
    email: 'maya@example.com',
    summary:
      'Final-year Computer Science student with strong foundations in Python, object-oriented design, RESTful web services, and relational databases. Seeking an entry-level Python Developer role.',
    skills: [
      'Python',
      'Flask',
      'Django',
      'RESTful APIs',
      'SQLite',
      'PostgreSQL',
      'SQLAlchemy',
      'Git',
      'Pytest',
      'Docker Basics',
      'Data Structures',
      'OOP',
    ],
    experience: [
      {
        company: 'Campus Computing Labs',
        role: 'Peer Programming Assistant & Lab Tutor',
        duration: 'Sep 2025 - Present',
        highlights: [
          'Guided 40+ undergraduate peers through Python algorithms, debugging recursion, and database schema normalization.',
          'Reviewed lab assignments for code clarity, edge-case test coverage, and PEP 8 compliance.',
        ],
      },
    ],
    education: [
      {
        institution: 'State University - College of Engineering',
        degree: 'B.S. in Computer Science (Final Year)',
        year: 'Graduating Spring 2026',
      },
    ],
    projects: [
      {
        name: 'Library Book Management System',
        description:
          'Engineered a complete web application utilizing Flask, SQLite, and SQLAlchemy ORM to manage student book checkout, inventory tracking, and overdue notifications.',
        technologies: ['Python', 'Flask', 'SQLite', 'SQLAlchemy', 'Jinja2'],
        impact: 'Implemented scoped database sessions and transaction rollbacks to prevent concurrent checkout collisions.',
      },
      {
        name: 'Real-Time Weather Analytics Dashboard',
        description:
          'Developed a Python analytics script consuming OpenWeatherMap REST API with caching, calculating 7-day precipitation averages and temperature trends.',
        technologies: ['Python', 'Requests', 'Pandas', 'REST APIs'],
        impact: 'Cut 10-city polling latency from 12s to 1.2s with asynchronous requests.',
      },
    ],
    rawText: `Maya Sharma\nmaya@example.com\nSan Jose, CA\n\nSUMMARY\nFinal-year Computer Science student with strong foundations in Python, object-oriented design, RESTful web services, and relational databases.\n\nTECHNICAL SKILLS\nPython, Flask, Django, RESTful APIs, SQLite, PostgreSQL, SQLAlchemy, Git, Pytest, Docker Basics\n\nPROJECTS\nLibrary Book Management System - Flask, SQLite, SQLAlchemy\nReal-Time Weather Analytics Dashboard - Python, Requests, Pandas`,
  };
}

// Pre-seeded demo sessions for Maya and general exploration (clearly labeled DEMO)
export function getDemoSessions(): InterviewSession[] {
  const maya = getMayaResume();

  return [
    {
      id: 'demo-session-maya-3',
      title: 'Python Developer & Behavioral Practice (Day 5)',
      status: 'completed',
      isDemo: true,
      createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
      completedAt: new Date(Date.now() - 86400000 * 1 + 1200000).toISOString(),
      currentQuestionIndex: 2,
      overallScore: 7.8,
      categoryScores: {
        Technical: 8.0,
        Behavioral: 7.6,
        'Problem Solving': 7.8,
      },
      practicePlan: [
        'Review Python Global Interpreter Lock (GIL) and multiprocess pool patterns.',
        'Structure project answers around business value and latency numbers.',
        'Practice STAR situation context brevity to leave more time for the result.',
      ],
      config: {
        jobRole: 'Python Developer',
        experienceLevel: 'Fresher',
        interviewType: 'Mixed',
        difficulty: 'Medium',
        questionCount: 3,
        useResume: true,
        resumeId: maya.id,
        timerEnabled: true,
        timeLimitPerQuestionSeconds: 180,
      },
      questions: [
        {
          question: {
            id: 'mq-1',
            questionNumber: 1,
            category: 'Technical',
            difficulty: 'Medium',
            questionText:
              'In Python, how do list comprehensions differ from generator expressions in terms of memory utilization and evaluation timing?',
            hint: 'Think about eager evaluation versus lazy iteration with yield.',
            keyConcepts: ['List Comprehension', 'Generators', 'Memory Consumption', 'Yield'],
          },
          userAnswer:
            'List comprehensions construct the entire list in memory immediately upon evaluation using square brackets. In contrast, generator expressions use parentheses and compute each value lazily on demand using the iterator protocol, which saves substantial memory when working with large datasets.',
          timeSpentSeconds: 58,
          evaluation: {
            questionId: 'mq-1',
            overallScore: 8.2,
            rubric: { relevance: 9, correctness: 8.5, clarity: 8.5, completeness: 8 },
            strengths: [
              'Clear distinction between eager in-memory allocation and lazy evaluation',
              'Correct syntax mention (brackets vs parentheses)',
            ],
            gaps: ['Could mention how to iterate over generator with next() or for-loop'],
            suggestions: ['Cite sys.getsizeof() as an example of proving memory difference'],
            strongerExample:
              'List comprehensions ([x for x in data]) allocate all elements in RAM immediately (O(N) memory). Generator expressions ((x for x in data)) return an iterator object computing values on demand (O(1) memory), ideal for streaming large datasets or file pipelines.',
            briefExplanation: 'Precise conceptual answer demonstrating solid Python memory fundamentals.',
            evaluatedAt: new Date(Date.now() - 86400000 * 1 + 200000).toISOString(),
          },
        },
        {
          question: {
            id: 'mq-2',
            questionNumber: 2,
            category: 'Technical',
            difficulty: 'Medium',
            questionText:
              'In your Library Book Management System built with Flask and SQLite, how did you handle database sessions and prevent concurrent checkout collisions on the same book?',
            hint: 'Address transactions, database locking, or application-level state checks.',
            keyConcepts: ['Flask', 'SQLite Concurrency', 'Transactions', 'ORM'],
          },
          userAnswer:
            'In my Flask application, I used SQLAlchemy scoped sessions so each request had an isolated session. During checkout, I enclosed the book availability check and checkout status update in an explicit database transaction block so that if two requests tried to check out the same book, the second transaction failed with a roll-back.',
          timeSpentSeconds: 84,
          evaluation: {
            questionId: 'mq-2',
            overallScore: 7.7,
            rubric: { relevance: 8.5, correctness: 8, clarity: 8, completeness: 7.5 },
            strengths: [
              'Demonstrated direct application to your personal resume project',
              'Correctly identified SQLAlchemy scoped session isolation',
            ],
            gaps: ['Could detail SQLite file-lock limitations and rollback retry strategy'],
            suggestions: ['Mention specific HTTP 409 Conflict status returned to the user'],
            strongerExample:
              'Using SQLAlchemy in Flask, I wrapped the checkout in a database transaction: querying the book with an availability filter, setting the checked-out flag, and committing. If SQLite locks or a concurrent transaction claims it first, we catch the IntegrityError, roll back, and return a 409 Conflict response.',
            briefExplanation: 'Solid practical project reflection with clean transactional thinking.',
            evaluatedAt: new Date(Date.now() - 86400000 * 1 + 500000).toISOString(),
          },
        },
        {
          question: {
            id: 'mq-3',
            questionNumber: 3,
            category: 'Behavioral',
            difficulty: 'Medium',
            questionText:
              'Tell me about a time when you struggled to understand a difficult programming concept or tool. How did you overcome the obstacle to deliver your work?',
            hint: 'Use the STAR method (Situation, Task, Action, Result).',
            keyConcepts: ['STAR Method', 'Growth Mindset', 'Debugging', 'Resourcefulness'],
          },
          userAnswer:
            'When building the Real-Time Weather Dashboard, I initially struggled with handling non-blocking API requests when polling multiple cities. I took two days to read Python documentation on asynchronous programming, wrote small isolated test scripts with asyncio and aiohttp, and asked a senior peer for a code review. As a result, the script fetched 10 city forecasts in 1.2 seconds instead of taking 12 seconds sequentially.',
          timeSpentSeconds: 92,
          evaluation: {
            questionId: 'mq-3',
            overallScore: 7.5,
            rubric: { relevance: 8.5, correctness: 8, clarity: 8, completeness: 7.5 },
            strengths: [
              'Excellent STAR structure with clear metric (12s down to 1.2s)',
              'Demonstrated proactive learning through small isolated experiments',
            ],
            gaps: ['Could explicitly emphasize what you learned about async error handling'],
            suggestions: ['Highlight how you shared this learning with other students'],
            strongerExample:
              'Situation: Sequential weather API calls took 12 seconds, blocking the UI. Task: Learn asynchronous network fetching to achieve sub-2-second responses. Action: Built small prototypes using aiohttp and gathered peer feedback on error handling. Result: Cut latency to 1.2 seconds (90% reduction) and delivered project ahead of deadline.',
            starFeedback: {
              situation: 'Sequential weather API latency causing 12-second blockages.',
              task: 'Master async requests under project deadline.',
              action: 'Researched documentation, wrote test scripts, requested peer code review.',
              result: 'Achieved 1.2 second response time (90% speedup).',
              score: 8.0,
              recommendations: 'Clarify how you handled intermittent API rate limits.',
            },
            briefExplanation: 'Very effective behavioral narrative grounded in authentic candidate experience.',
            evaluatedAt: new Date(Date.now() - 86400000 * 1 + 800000).toISOString(),
          },
        },
      ],
    },
    {
      id: 'demo-session-maya-2',
      title: 'Python Data Structures & REST APIs (Day 3)',
      status: 'completed',
      isDemo: true,
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      completedAt: new Date(Date.now() - 86400000 * 3 + 900000).toISOString(),
      currentQuestionIndex: 1,
      overallScore: 7.1,
      categoryScores: {
        Technical: 7.2,
        'API Design': 7.0,
      },
      practicePlan: ['Focus on HTTP idempotency and REST status code precision.'],
      config: {
        jobRole: 'Python Developer',
        experienceLevel: 'Fresher',
        interviewType: 'Technical',
        difficulty: 'Easy',
        questionCount: 2,
        useResume: false,
        timerEnabled: true,
        timeLimitPerQuestionSeconds: 180,
      },
      questions: [
        {
          question: {
            id: 'mq2-1',
            questionNumber: 1,
            category: 'Technical',
            difficulty: 'Easy',
            questionText: 'What is the difference between mutable and immutable types in Python? Give two examples of each.',
            hint: 'Think about modifying in place versus creating new objects.',
            keyConcepts: ['Mutability', 'Lists', 'Tuples', 'Dictionaries'],
          },
          userAnswer:
            'Mutable objects can have their values modified after creation without changing identity, like lists and dictionaries. Immutable objects cannot be changed once created, like integers, strings, and tuples.',
          timeSpentSeconds: 45,
          evaluation: {
            questionId: 'mq2-1',
            overallScore: 7.3,
            rubric: { relevance: 8, correctness: 8, clarity: 7.5, completeness: 7 },
            strengths: ['Correct categorization of list, dict, str, tuple'],
            gaps: ['Could mention id() or memory implications with default arguments'],
            suggestions: ['Explain how mutable default arguments can cause unexpected bugs'],
            strongerExample:
              'Mutable types (e.g., lists, dicts) allow in-place modification. Immutable types (e.g., ints, strings, tuples) cannot be altered; any modification creates a new object in memory with a different id().',
            briefExplanation: 'Good foundational definition.',
            evaluatedAt: new Date(Date.now() - 86400000 * 3 + 120000).toISOString(),
          },
        },
      ],
    },
    {
      id: 'demo-session-maya-1',
      title: 'Initial Python Diagnostic Mock (Day 1)',
      status: 'completed',
      isDemo: true,
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      completedAt: new Date(Date.now() - 86400000 * 5 + 800000).toISOString(),
      currentQuestionIndex: 1,
      overallScore: 6.1,
      categoryScores: {
        Technical: 6.2,
        Behavioral: 6.0,
      },
      practicePlan: ['Structure answers with concrete definitions before code examples.'],
      config: {
        jobRole: 'Python Developer',
        experienceLevel: 'Fresher',
        interviewType: 'Mixed',
        difficulty: 'Easy',
        questionCount: 2,
        useResume: false,
        timerEnabled: true,
        timeLimitPerQuestionSeconds: 180,
      },
      questions: [
        {
          question: {
            id: 'mq1-1',
            questionNumber: 1,
            category: 'Technical',
            difficulty: 'Easy',
            questionText: 'Explain how Python handles exception handling with try, except, else, and finally blocks.',
            hint: 'Describe when each clause executes.',
            keyConcepts: ['Exception Handling', 'Try/Except', 'Finally'],
          },
          userAnswer:
            'Try contains code that might fail. Except catches the exception. Finally always runs regardless of whether an exception occurred.',
          timeSpentSeconds: 40,
          evaluation: {
            questionId: 'mq1-1',
            overallScore: 6.1,
            rubric: { relevance: 7, correctness: 7, clarity: 6.5, completeness: 5.5 },
            strengths: ['Captured the basic role of try, except, and finally'],
            gaps: ['Omitted the else block explanation', 'Did not mention specific vs generic exception catching'],
            suggestions: ['Explain that else runs only if no exception was raised'],
            strongerExample:
              'try contains risky code. except catches specific exceptions. else executes only if no exception occurred. finally always executes, primarily used for cleanup like closing file handles.',
            briefExplanation: 'Accurate basics, but missing the else clause and cleanup rationale.',
            evaluatedAt: new Date(Date.now() - 86400000 * 5 + 90000).toISOString(),
          },
        },
      ],
    },
  ];
}

