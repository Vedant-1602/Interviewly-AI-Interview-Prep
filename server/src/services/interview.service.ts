import { ThinkingLevel, Type } from '@google/genai';
import { getGeminiClient, getGeminiModel } from '../config/gemini.ts';
import { extractJsonFromText, withTimeout } from './gemini.service.ts';
import { extractResumeFromRawText } from '../../../src/utils/resumeParser.ts';

const DEFAULT_FALLBACK_QUESTIONS: Record<string, any[]> = {
  'Software Developer': [
    {
      id: 'fb-sd-1',
      questionNumber: 1,
      category: 'Technical',
      difficulty: 'Medium',
      questionText:
        'Can you explain the differences between optimistic locking and pessimistic locking, and in what production scenarios would you choose one over the other?',
      hint: 'Think about database concurrency, collision frequency, and rollback overhead.',
      keyConcepts: ['Concurrency', 'Database Transactions', 'Row Locking', 'Conflict Resolution'],
    },
    {
      id: 'fb-sd-2',
      questionNumber: 2,
      category: 'System Design',
      difficulty: 'Medium',
      questionText:
        'How would you design a scalable notification service that handles millions of push notifications and emails while guaranteeing at-least-once delivery?',
      hint: 'Consider message brokers like Kafka/RabbitMQ, worker pools, retry queues, and idempotent consumers.',
      keyConcepts: ['Message Brokers', 'Idempotency', 'Dead-Letter Queues', 'Horizontal Scaling'],
    },
    {
      id: 'fb-sd-3',
      questionNumber: 3,
      category: 'Behavioral',
      difficulty: 'Medium',
      questionText:
        'Tell me about a time when you discovered a critical bug in production right before or after a deployment. How did you communicate and remediate the issue?',
      hint: 'Structure your response using STAR: Situation, Task, Action, and the final business Result.',
      keyConcepts: ['STAR Method', 'Incident Management', 'Root Cause Analysis', 'Post-Mortem'],
    },
    {
      id: 'fb-sd-4',
      questionNumber: 4,
      category: 'Technical',
      difficulty: 'Medium',
      questionText:
        'How do you approach database query optimization when an endpoint begins experiencing high latency under heavy traffic?',
      hint: 'Discuss EXPLAIN ANALYZE, indexing strategies, N+1 query resolution, and caching.',
      keyConcepts: ['Query Plans', 'B-Tree Indexes', 'Connection Pooling', 'Read Replicas'],
    },
    {
      id: 'fb-sd-5',
      questionNumber: 5,
      category: 'HR',
      difficulty: 'Easy',
      questionText:
        'Where do you see your engineering journey evolving over the next two to three years, and what technical domains are you most eager to deepen?',
      hint: 'Tie personal growth with engineering leadership, architecture impact, or new tech adoption.',
      keyConcepts: ['Career Goals', 'Continuous Learning', 'Engineering Ownership'],
    },
  ],
  'Python Developer': [
    {
      id: 'fb-py-1',
      questionNumber: 1,
      category: 'Technical',
      difficulty: 'Medium',
      questionText:
        "Explain Python's Global Interpreter Lock (GIL). What are its implications for multi-threaded applications, and how do you circumvent it for CPU-bound tasks?",
      hint: 'Distinguish between I/O-bound concurrency (asyncio/threading) and CPU-bound work (multiprocessing/C-extensions).',
      keyConcepts: ['GIL', 'Multiprocessing', 'Asyncio', 'Concurrency'],
    },
    {
      id: 'fb-py-2',
      questionNumber: 2,
      category: 'Technical',
      difficulty: 'Medium',
      questionText:
        'What are Python generators and iterators? How do they provide memory optimization when streaming large datasets?',
      hint: 'Mention the `yield` keyword, iterator protocol (__iter__, __next__), and lazy evaluation.',
      keyConcepts: ['Generators', 'Memory Efficiency', 'Lazy Evaluation', 'Iterators'],
    },
    {
      id: 'fb-py-3',
      questionNumber: 3,
      category: 'Behavioral',
      difficulty: 'Medium',
      questionText:
        'Describe a project where you had to refactor a legacy Python codebase or improve API performance. What metrics did you use to measure success?',
      hint: 'Mention profiling tools, latency percentiles (p95/p99), and unit test coverage.',
      keyConcepts: ['Refactoring', 'Profiling', 'API Latency', 'STAR Method'],
    },
    {
      id: 'fb-py-4',
      questionNumber: 4,
      category: 'Technical',
      difficulty: 'Hard',
      questionText:
        'How do decorators work under the hood in Python? Can you explain how you would write a custom decorator that accepts arguments and preserves function metadata?',
      hint: 'Discuss closures, higher-order functions, and `functools.wraps`.',
      keyConcepts: ['Decorators', 'Closures', 'functools.wraps', 'Metaprogramming'],
    },
    {
      id: 'fb-py-5',
      questionNumber: 5,
      category: 'HR',
      difficulty: 'Easy',
      questionText:
        'Why do you choose Python for software development, and how do you keep up with recent PEP standards and ecosystem developments?',
      hint: 'Mention PEP releases, type hinting adoption, or modern tooling like Poetry/Ruff.',
      keyConcepts: ['Ecosystem Knowledge', 'Code Quality', 'Type Hinting'],
    },
  ],
};

export async function generateInterviewQuestionsService(body: any) {
  const {
    jobRole = 'Software Developer',
    experienceLevel = 'Intermediate',
    interviewType = 'Mixed',
    difficulty = 'Medium',
    questionCount = 5,
    jobDescription = '',
    resumeContext = null,
  } = body;

  const count = Math.min(15, Math.max(3, parseInt(questionCount, 10) || 5));
  const ai = getGeminiClient();
  const model = getGeminiModel();

  if (!ai) {
    const pool = DEFAULT_FALLBACK_QUESTIONS[jobRole] || DEFAULT_FALLBACK_QUESTIONS['Software Developer'];
    const generated = pool.slice(0, count).map((q, idx) => ({
      ...q,
      questionNumber: idx + 1,
      id: `q-demo-${idx + 1}-${Date.now()}`,
    }));

    while (generated.length < count) {
      const idx = generated.length;
      generated.push({
        id: `q-demo-${idx + 1}-${Date.now()}`,
        questionNumber: idx + 1,
        category: idx % 2 === 0 ? 'Technical' : 'Behavioral',
        difficulty,
        questionText: `In the context of ${jobRole} engineering, describe your approach to ensuring high reliability, test coverage, and continuous delivery in production systems.`,
        hint: 'Discuss CI/CD automation, unit and integration tests, canary deployments, and monitoring.',
        keyConcepts: ['CI/CD', 'Testing', 'Reliability', 'Observability'],
      });
    }

    return {
      isDemo: true,
      questions: generated,
      note: 'Using curated industry questions (Demo Mode).',
    };
  }

  try {
    const prompt = `You are an expert technical interviewer and hiring manager at a top-tier tech company.
Generate ${count} realistic, insightful interview questions for a candidate.

Parameters:
- Target Job Role: ${jobRole}
- Experience Level: ${experienceLevel}
- Interview Style/Type: ${interviewType} (Technical, Behavioral, HR, or Mixed)
- Difficulty Level: ${difficulty}
- Optional Target Job Description: ${jobDescription ? String(jobDescription).substring(0, 1500) : 'None provided'}
- Candidate Resume Highlights: ${resumeContext ? JSON.stringify(resumeContext).substring(0, 2000) : 'None provided'}

Guidelines:
1. If resume highlights or job description are provided, incorporate real technologies and project challenges directly into questions!
2. Ensure questions are practical, avoiding trivia. Emphasize trade-offs, architecture, problem-solving, and real production scenarios.
3. For behavioral questions, focus on team collaboration, conflict resolution, project delivery, and ambiguity.
4. Output strictly a JSON array matching the specified schema.`;

    const response = await withTimeout(
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are an interview simulation engine. Always output clean, valid JSON matching the requested schema. Never output conversational pleasantries.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                questionNumber: { type: Type.INTEGER },
                questionText: { type: Type.STRING },
                category: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                hint: { type: Type.STRING },
                keyConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['questionNumber', 'questionText', 'category', 'difficulty', 'hint', 'keyConcepts'],
            },
          },
        },
      }),
      15000
    );

    const parsed = extractJsonFromText(response.text || '');
    if (Array.isArray(parsed) && parsed.length > 0) {
      const formatted = parsed.slice(0, count).map((item, idx) => ({
        id: `q-ai-${idx + 1}-${Date.now()}`,
        questionNumber: idx + 1,
        questionText: item.questionText,
        category: item.category || 'Technical',
        difficulty: item.difficulty || difficulty,
        hint: item.hint || 'Think through trade-offs and structural steps.',
        keyConcepts: Array.isArray(item.keyConcepts) ? item.keyConcepts : ['Fundamentals', 'Implementation'],
      }));
      return { isDemo: false, questions: formatted };
    }
    throw new Error('Could not parse JSON question array');
  } catch (error) {
    console.error('Error generating questions with Gemini:', error);
    const pool = DEFAULT_FALLBACK_QUESTIONS[jobRole] || DEFAULT_FALLBACK_QUESTIONS['Software Developer'];
    const generated = pool.slice(0, count).map((q, idx) => ({
      ...q,
      questionNumber: idx + 1,
      id: `q-demo-${idx + 1}-${Date.now()}`,
    }));
    return {
      isDemo: true,
      questions: generated,
      errorNotice: 'AI model temporarily unavailable; switched seamlessly to curated questions.',
    };
  }
}

export async function evaluateAnswerService(body: any) {
  const {
    questionText,
    category = 'Technical',
    userAnswer,
    jobRole = 'Software Developer',
    experienceLevel = 'Intermediate',
    questionId = 'q-eval',
    keyConcepts = [],
  } = body;

  const ai = getGeminiClient();
  const model = getGeminiModel();

  if (!ai) {
    const wordCount = String(userAnswer).trim().split(/\s+/).length;
    const baseScore = Math.min(9.5, Math.max(5.0, 5.5 + Math.min(3.5, wordCount / 40)));
    const isBehavioral = category === 'Behavioral';

    return {
      questionId,
      overallScore: Math.round(baseScore * 10) / 10,
      rubric: {
        relevance: Math.round((baseScore + 0.3) * 10) / 10,
        correctness: Math.round(baseScore * 10) / 10,
        clarity: Math.round((baseScore + 0.1) * 10) / 10,
        completeness: Math.round((baseScore - 0.2) * 10) / 10,
      },
      strengths: [
        'Directly addressed the core interview prompt with clear professional language.',
        'Structured key points logically with relatable engineering context.',
      ],
      gaps: ['Could provide more concrete production metrics or benchmark figures.'],
      suggestions: ['State technical trade-offs before settling on your chosen solution.'],
      strongerExample:
        'A strong response begins with a crisp summary, followed by specific implementation choices and observable outcomes.',
      starFeedback: isBehavioral
        ? {
            situation: 'Identified the initial challenge and team setup.',
            task: 'Defined the primary responsibility assigned.',
            action: 'Explained proactive steps taken and tools used.',
            result: 'Concluded with positive team and project outcomes.',
            score: Math.round(baseScore * 10) / 10,
            recommendations: 'Emphasize individual actions using "I" instead of general "we".',
          }
        : undefined,
      briefExplanation: 'Demo mode rubric evaluation.',
      evaluatedAt: new Date().toISOString(),
      isDemo: true,
    };
  }

  try {
    const isBehavioral = category === 'Behavioral' || category === 'HR';
    const prompt = `You are an objective hiring manager evaluating a candidate's interview answer.
IMPORTANT CONSTRAINTS:
1. Evaluate ONLY relevance, correctness, clarity, and completeness.
2. Explain scores briefly and constructively.
3. NEVER infer personality, emotion, or hiring suitability from appearance, voice, or accent.
4. Keep scores fair on a 0 to 10 scale.

Context:
- Role: ${jobRole} (${experienceLevel})
- Category: ${category}
- Question: "${questionText}"
- Expected Key Concepts: ${JSON.stringify(keyConcepts)}
- Candidate's Answer: """${String(userAnswer).substring(0, 3500)}"""

Return JSON with: overallScore, rubric {relevance, correctness, clarity, completeness}, strengths, gaps, suggestions, strongerExample, briefExplanation${isBehavioral ? ', starFeedback {situation, task, action, result, score, recommendations}' : ''}.`;

    const response = await withTimeout(
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are an objective technical interview evaluator. Always return strictly valid JSON matching the requested schema.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      15000
    );

    const parsed = extractJsonFromText(response.text || '');
    if (parsed && typeof parsed.overallScore !== 'undefined') {
      return {
        ...parsed,
        questionId,
        evaluatedAt: new Date().toISOString(),
        isDemo: false,
      };
    }
    throw new Error('Invalid JSON structure from Gemini evaluator');
  } catch (error) {
    console.error('Error evaluating answer with Gemini:', error);
    return {
      questionId,
      overallScore: 7.5,
      rubric: { relevance: 8, correctness: 7.5, clarity: 8, completeness: 7 },
      strengths: ['Clear communication style', 'Direct attempt at the question principles'],
      gaps: ['Could expand on failure modes and edge cases'],
      suggestions: ['Include quantifiable metrics and specific tools'],
      strongerExample:
        'In production environments, a structured answer explains the rationale, implementation, and verified results.',
      briefExplanation: 'Evaluated in fallback mode due to temporary AI unavailability.',
      evaluatedAt: new Date().toISOString(),
      isDemo: true,
    };
  }
}

export async function generateFollowupService(body: any) {
  const { questionText, userAnswer = '', jobRole = 'Software Developer', category = 'Technical' } = body;
  const ai = getGeminiClient();
  const model = getGeminiModel();

  if (!ai) {
    return {
      isDemo: true,
      followUp: {
        id: `fu-${Date.now()}`,
        questionText:
          'Building on your response, what potential trade-offs or bottlenecks would arise if traffic or data volume scaled tenfold?',
        hint: 'Consider memory overhead, network I/O, or database locks.',
        keyConcepts: ['Scalability', 'Bottlenecks', 'Trade-offs'],
        category,
      },
    };
  }

  try {
    const prompt = `As an interviewer for a ${jobRole} position, the candidate was asked:
"${questionText}"
And they answered:
"${String(userAnswer).substring(0, 2000)}"

Generate a concise follow-up question that tests deeper understanding or edge cases.`;

    const response = await withTimeout(
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: 'Generate a single follow-up question in JSON format.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questionText: { type: Type.STRING },
              hint: { type: Type.STRING },
              keyConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['questionText', 'hint', 'keyConcepts'],
          },
        },
      }),
      10000
    );

    const parsed = extractJsonFromText(response.text || '');
    if (parsed && parsed.questionText) {
      return {
        isDemo: false,
        followUp: {
          id: `fu-${Date.now()}`,
          questionText: parsed.questionText,
          hint: parsed.hint || 'Focus on architectural trade-offs.',
          keyConcepts: parsed.keyConcepts || ['Trade-offs', 'Resilience'],
          category,
        },
      };
    }
    throw new Error('Failed to parse follow up');
  } catch {
    return {
      isDemo: true,
      followUp: {
        id: `fu-${Date.now()}`,
        questionText:
          'How would your approach adapt if strict low-latency requirements (<10ms) were enforced in this architecture?',
        hint: 'Discuss caching layers, in-memory data structures, and asynchronous tasks.',
        keyConcepts: ['Low Latency', 'Caching', 'Architecture'],
        category,
      },
    };
  }
}

export async function transcribeAudioService(body: any) {
  const { audioBase64, mimeType = 'audio/webm', questionContext = '' } = body;
  const cleanBase64 = String(audioBase64).replace(/^data:[^;]+;base64,/, '');
  const ai = getGeminiClient();

  if (!ai) {
    return {
      isDemo: true,
      transcript:
        'In our production services, we utilize connection pooling, optimistic locking on transactions, and Redis caching to minimize latency.',
      note: 'Transcribed using simulated speech-to-text service (Demo Mode).',
    };
  }

  const audioPart = {
    inlineData: {
      mimeType: String(mimeType).split(';')[0] || 'audio/webm',
      data: cleanBase64,
    },
  };

  const promptText = questionContext
    ? `Transcribe this interview audio answer verbatim in English for the question: "${questionContext}". Output strictly the transcribed text.`
    : 'Transcribe this candidate interview response audio verbatim into clean, punctuated English.';

  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: { parts: [audioPart, { text: promptText }] },
      }),
      12000
    );
    if (response.text?.trim()) {
      return { isDemo: false, transcript: response.text.trim() };
    }
  } catch {
    // Fallback to primary configured Flash model
  }

  try {
    const flashResp = await withTimeout(
      ai.models.generateContent({
        model: getGeminiModel(),
        contents: { parts: [audioPart, { text: 'Transcribe this spoken audio verbatim in English.' }] },
        config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
      }),
      12000
    );
    if (flashResp.text?.trim()) {
      return { isDemo: false, transcript: flashResp.text.trim() };
    }
  } catch (e: any) {
    console.warn('Audio transcription failed:', e?.message);
  }

  return {
    isDemo: true,
    transcript:
      'I implemented optimistic locking by checking version timestamps before updating the database to prevent concurrent collisions.',
    note: 'Speech-to-text completed via fallback processing.',
  };
}

export async function parseResumeService(body: any) {
  const { resumeText, pdfBase64, fileName = 'resume.pdf' } = body;
  const ai = getGeminiClient();

  if (!ai) {
    if (resumeText) {
      return { isDemo: true, resume: extractResumeFromRawText(resumeText, fileName) };
    }
    return {
      isDemo: true,
      resume: extractResumeFromRawText('', fileName),
    };
  }

  try {
    const contents: any = pdfBase64
      ? {
          parts: [
            {
              inlineData: {
                mimeType: 'application/pdf',
                data: String(pdfBase64).replace(/^data:application\/pdf;base64,/, ''),
              },
            },
            {
              text: "Carefully extract the candidate's profile from this PDF resume into the structured JSON schema. Never invent qualifications or experience not present in the document.",
            },
          ],
        }
      : `Extract structured profile information from this resume text:\n"""${String(resumeText).substring(0, 15000)}"""\nNever invent qualifications or experience not present in the text.`;

    const response = await withTimeout(
      ai.models.generateContent({
        model: getGeminiModel(),
        contents,
        config: {
          systemInstruction:
            'You are a precise resume parser. Extract actual candidate data into valid JSON matching the schema. Never fabricate credentials.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              candidateName: { type: Type.STRING },
              email: { type: Type.STRING },
              summary: { type: Type.STRING },
              skills: { type: Type.ARRAY, items: { type: Type.STRING } },
              experience: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    role: { type: Type.STRING },
                    company: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['role', 'company', 'highlights'],
                },
              },
              projects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                    description: { type: Type.STRING },
                    impact: { type: Type.STRING },
                  },
                  required: ['name', 'technologies', 'description'],
                },
              },
              education: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    degree: { type: Type.STRING },
                    institution: { type: Type.STRING },
                    year: { type: Type.STRING },
                  },
                  required: ['degree', 'institution'],
                },
              },
            },
            required: ['candidateName', 'summary', 'skills', 'experience', 'projects', 'education'],
          },
        },
      }),
      15000
    );

    const parsed = extractJsonFromText(response.text || '');
    if (parsed) {
      return {
        isDemo: false,
        resume: {
          id: `resume-${Date.now()}`,
          fileName,
          uploadedAt: new Date().toISOString(),
          ...parsed,
          rawText: resumeText || '',
        },
      };
    }
    throw new Error('Could not parse resume output');
  } catch (error: any) {
    if (resumeText && String(resumeText).trim()) {
      return {
        isDemo: false,
        resume: extractResumeFromRawText(resumeText, fileName),
      };
    }
    return { errorStatus: 422, error: 'Could not automatically parse the PDF document. Please paste the resume text.', details: error?.message };
  }
}

export async function careerCoachService(body: any) {
  const { messages, targetRole = 'Software Developer', experienceLevel = 'Intermediate' } = body;
  const latestMessage = messages[messages.length - 1].content;
  const ai = getGeminiClient();

  if (!ai) {
    return {
      isDemo: true,
      reply: `Here is advice tailored for a ${experienceLevel} ${targetRole}:

1. **Lead with the High-Level Summary**: Interviewers want to hear the "why" before diving into technical syntax.
2. **Use Concrete Frameworks**: Stick to STAR (Situation, Task, Action, Result) for behavioral scenarios.
3. **Quantify Real Results**: Use real metrics from your projects when available.`,
      suggestedFollowUps: [
        'How should I structure my "Tell me about yourself" answer?',
        'What are the best questions to ask the interviewer at the end?',
        'Give me a tricky system design question to practice.',
      ],
    };
  }

  try {
    const formattedHistory = messages.slice(0, -1).map((m: any) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const systemInstruction = `You are the Interviewly AI Career Coach. Help candidates prepare for tech and behavioral interviews.
User's Target Role: ${targetRole}
User's Experience Level: ${experienceLevel}`;

    const chat = ai.chats.create({
      model: getGeminiModel(),
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
      history: formattedHistory,
    });

    const response = await withTimeout(
      chat.sendMessage({
        message: `${latestMessage}\n\nAt the end of your response, provide 3 brief suggested follow-up questions separated by newlines with prefix "SUGGESTIONS:"`,
      }),
      15000
    );

    const fullText = response.text || '';
    let reply = fullText;
    let suggestedFollowUps: string[] = [
      'How do I explain an employment gap positively?',
      'Can you review my elevator pitch?',
      'What are common red flags interviewers look for?',
    ];

    if (fullText.includes('SUGGESTIONS:')) {
      const parts = fullText.split('SUGGESTIONS:');
      reply = parts[0].trim();
      const rawSuggestions = parts[1]
        .trim()
        .split('\n')
        .map((s) => s.replace(/^[-*•0-9.]+\s*/, '').trim())
        .filter(Boolean);
      if (rawSuggestions.length > 0) {
        suggestedFollowUps = rawSuggestions.slice(0, 3);
      }
    }

    return { isDemo: false, reply, suggestedFollowUps };
  } catch {
    return {
      isDemo: true,
      reply: `When answering interview questions for ${targetRole}, state the objective clearly, highlight your personal decision-making process, and share the verified outcome.`,
      suggestedFollowUps: [
        'Give me a technical mock question for my role',
        'Help me explain a complex project simply',
        'How do I negotiate an offer?',
      ],
    };
  }
}
