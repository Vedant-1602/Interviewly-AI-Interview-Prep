import React, { useState } from 'react';
import {
  PlayCircle,
  FileText,
  Clock,
  Sparkles,
  Sliders,
  Briefcase,
  Layers,
  GraduationCap,
  Gauge,
  HelpCircle,
  Check,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  DifficultyLevel,
  ExperienceLevel,
  InterviewConfig,
  InterviewType,
  ParsedResume,
  QuestionCount,
} from '../types/interview';

interface InterviewSetupViewProps {
  onStartSession: (config: InterviewConfig) => Promise<void>;
  savedResume: ParsedResume | null;
  onNavigateToResume: () => void;
  isLoading: boolean;
  prefillTopic?: { topic: string; role: string } | null;
}

const PRESET_ROLES = [
  'Software Developer',
  'Python Developer',
  'Java Developer',
  'AI/ML Engineer',
  'Data Analyst',
  'Custom Role',
];

const EXPERIENCE_LEVELS: { id: ExperienceLevel; label: string; desc: string }[] = [
  { id: 'Fresher', label: 'Fresher / Entry Level', desc: '0 - 1 years • Core fundamentals & potential' },
  { id: 'Intermediate', label: 'Intermediate / Mid-Level', desc: '2 - 4 years • Practical design & production systems' },
  { id: 'Experienced', label: 'Experienced / Senior', desc: '5+ years • Architecture, tradeoffs & leadership' },
];

const INTERVIEW_TYPES: { id: InterviewType; label: string; desc: string; icon: string }[] = [
  { id: 'Technical', label: 'Technical Depth', desc: 'Algorithms, system internals, coding logic, and architecture', icon: '💻' },
  { id: 'Behavioral', label: 'Behavioral (STAR)', desc: 'Conflict resolution, team leadership, project hurdles, ownership', icon: '🤝' },
  { id: 'HR', label: 'HR & Cultural Fit', desc: 'Motivation, career roadmap, collaboration, salary alignment', icon: '🎯' },
  { id: 'Mixed', label: 'Mixed Comprehensive', desc: 'Realistic blend of technical, situational, and behavioral questions', icon: '⚡' },
];

const DIFFICULTIES: { id: DifficultyLevel; label: string; desc: string; badge: string }[] = [
  { id: 'Easy', label: 'Easy', desc: 'Foundational concepts and direct questions', badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
  { id: 'Medium', label: 'Medium', desc: 'Realistic industry benchmark scenarios', badge: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' },
  { id: 'Hard', label: 'Hard', desc: 'High concurrency, edge cases, and deep tradeoffs', badge: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' },
];

export const InterviewSetupView: React.FC<InterviewSetupViewProps> = ({
  onStartSession,
  savedResume,
  onNavigateToResume,
  isLoading,
  prefillTopic,
}) => {
  const [selectedRole, setSelectedRole] = useState<string>(prefillTopic?.role || 'Software Developer');
  const [customRoleInput, setCustomRoleInput] = useState<string>('');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('Intermediate');
  const [interviewType, setInterviewType] = useState<InterviewType>('Mixed');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Medium');
  const [questionCount, setQuestionCount] = useState<QuestionCount>(5);
  const [jobDescription, setJobDescription] = useState<string>(
    prefillTopic?.topic ? `Focus areas for this session: ${prefillTopic.topic}` : ''
  );
  const [useResume, setUseResume] = useState<boolean>(Boolean(savedResume));
  const [timerEnabled, setTimerEnabled] = useState<boolean>(true);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(3); // 3 mins per question
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const effectiveRole = selectedRole === 'Custom Role' ? customRoleInput.trim() : selectedRole;
    if (!effectiveRole) {
      setErrorMsg('Please specify a custom job role title.');
      return;
    }

    const config: InterviewConfig = {
      jobRole: effectiveRole,
      customRole: selectedRole === 'Custom Role' ? customRoleInput : undefined,
      experienceLevel,
      interviewType,
      difficulty,
      questionCount,
      jobDescription: jobDescription.trim() || undefined,
      useResume: useResume && Boolean(savedResume),
      resumeId: savedResume?.id,
      timerEnabled,
      timeLimitPerQuestionSeconds: timeLimitMinutes * 60,
    };

    try {
      await onStartSession(config);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to initialize interview. Please try again.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-200">
      {/* Intro Header */}
      <div className="space-y-2">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Sliders className="w-7 h-7 text-purple-600 dark:text-purple-400" />
          Set Up Your Mock Interview
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Tailor question categories, depth, and duration to match your target job requirements.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Step 1: Job Role Selection */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <label className="block text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            1. Select Target Job Role
          </label>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose a common engineering profile or define a custom role title.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {PRESET_ROLES.map((role) => {
              const isSelected = selectedRole === role;
              return (
                <button
                  type="button"
                  key={role}
                  onClick={() => setSelectedRole(role)}
                  className={`p-3.5 rounded-2xl text-left border text-sm font-semibold transition-all duration-150 flex items-center justify-between ${
                    isSelected
                      ? 'border-purple-600 bg-purple-50/70 text-purple-900 dark:bg-purple-950/60 dark:border-purple-500 dark:text-white shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-purple-300 dark:hover:border-purple-700'
                  }`}
                >
                  <span>{role}</span>
                  {isSelected && <Check className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
                </button>
              );
            })}
          </div>

          {selectedRole === 'Custom Role' && (
            <div className="pt-2 animate-in fade-in duration-150">
              <label htmlFor="custom-role-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Enter Custom Job Title
              </label>
              <input
                id="custom-role-input"
                type="text"
                value={customRoleInput}
                onChange={(e) => setCustomRoleInput(e.target.value)}
                placeholder="e.g. DevOps Engineer, Android Architect, QA Automation Specialist"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>
          )}
        </div>

        {/* Step 2: Experience & Difficulty */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Experience Level */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <label className="block text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              2. Experience Level
            </label>

            <div className="space-y-2.5">
              {EXPERIENCE_LEVELS.map((level) => {
                const isSelected = experienceLevel === level.id;
                return (
                  <button
                    type="button"
                    key={level.id}
                    onClick={() => setExperienceLevel(level.id)}
                    className={`w-full p-3.5 rounded-2xl text-left border transition-all ${
                      isSelected
                        ? 'border-purple-600 bg-purple-50/70 text-purple-950 dark:bg-purple-950/60 dark:border-purple-500 dark:text-white shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-purple-300 dark:hover:border-purple-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{level.label}</span>
                      {isSelected && <Check className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 block">
                      {level.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <label className="block text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Gauge className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              3. Difficulty Level
            </label>

            <div className="space-y-2.5">
              {DIFFICULTIES.map((diff) => {
                const isSelected = difficulty === diff.id;
                return (
                  <button
                    type="button"
                    key={diff.id}
                    onClick={() => setDifficulty(diff.id)}
                    className={`w-full p-3.5 rounded-2xl text-left border transition-all ${
                      isSelected
                        ? 'border-purple-600 bg-purple-50/70 text-purple-950 dark:bg-purple-950/60 dark:border-purple-500 dark:text-white shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-purple-300 dark:hover:border-purple-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{diff.label}</span>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${diff.badge}`}>
                        {diff.label}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 block">
                      {diff.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Step 3: Interview Type & Session Length */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <label className="block text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            4. Interview Style & Question Count
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {INTERVIEW_TYPES.map((type) => {
              const isSelected = interviewType === type.id;
              return (
                <button
                  type="button"
                  key={type.id}
                  onClick={() => setInterviewType(type.id)}
                  className={`p-4 rounded-2xl text-left border transition-all flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-purple-600 bg-purple-50/70 text-purple-950 dark:bg-purple-950/60 dark:border-purple-500 dark:text-white shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-purple-300 dark:hover:border-purple-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{type.icon}</span>
                    {isSelected && <Check className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
                  </div>
                  <div>
                    <h5 className="font-bold text-sm">{type.label}</h5>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {type.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-sm font-bold text-slate-900 dark:text-white block">
                Session Length
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Choose the number of questions for this session
              </span>
            </div>

            <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              {([5, 10, 15] as QuestionCount[]).map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setQuestionCount(count)}
                  className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    questionCount === count
                      ? 'bg-white dark:bg-purple-600 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {count} Questions
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Step 4: Resume Integration & Job Description */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <label className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              5. Personalization: Resume & Job Posting
            </label>
          </div>

          {/* Resume link option */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-slate-900 dark:text-white">
                  Link Uploaded Resume
                </span>
                {savedResume && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Ready ({savedResume.skills.length} skills found)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {savedResume
                  ? `Active resume: "${savedResume.fileName}". Questions will challenge your actual projects.`
                  : 'No resume parsed yet. Upload your resume in Resume Studio for custom project drill downs.'}
              </p>
            </div>

            {savedResume ? (
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={useResume}
                  onChange={(e) => setUseResume(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-purple-600"></div>
              </label>
            ) : (
              <button
                type="button"
                onClick={onNavigateToResume}
                className="px-3.5 py-1.5 rounded-xl border border-purple-300 dark:border-purple-700 text-xs font-semibold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950 transition-colors"
              >
                Upload Resume First
              </button>
            )}
          </div>

          {/* Optional Job Description */}
          <div className="space-y-2">
            <label htmlFor="jd-textarea" className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Target Job Description or Focus Notes (Optional)
            </label>
            <textarea
              id="jd-textarea"
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste specific job requirements, company stack, or key domains (e.g., 'Looking for senior engineer with experience in distributed cache eviction and GraphQL')..."
              className="w-full p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Timer Settings */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950 flex items-center justify-center text-purple-600 dark:text-purple-400">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-semibold text-slate-900 dark:text-white block">
                  Per-Question Timer
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {timerEnabled
                    ? `Active limit: ${timeLimitMinutes} minutes per question (can pause anytime)`
                    : 'Timer disabled'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {timerEnabled && (
                <select
                  value={timeLimitMinutes}
                  onChange={(e) => setTimeLimitMinutes(parseInt(e.target.value, 10))}
                  aria-label="Timer duration per question"
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value={2}>2 Minutes</option>
                  <option value={3}>3 Minutes (Standard)</option>
                  <option value={5}>5 Minutes</option>
                </select>
              )}

              <button
                type="button"
                onClick={() => setTimerEnabled(!timerEnabled)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  timerEnabled
                    ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800'
                    : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                }`}
              >
                {timerEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          </div>
        </div>

        {/* Start Button */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-purple-500" />
            AI generates dynamic questions based on your selections with instant rubric evaluation.
          </p>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-lg shadow-purple-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Preparing Questions...</span>
              </>
            ) : (
              <>
                <PlayCircle className="w-5 h-5" />
                <span>Begin interview</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
