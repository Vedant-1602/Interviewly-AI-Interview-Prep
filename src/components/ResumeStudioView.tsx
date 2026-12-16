import React, { useState, useRef } from 'react';
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  Trash2,
  Plus,
  X,
  PlayCircle,
  Briefcase,
  GraduationCap,
  Sparkles,
  AlertCircle,
  Loader2,
  Code2,
  Edit2,
  Save,
} from 'lucide-react';
import { ParsedResume } from '../types/interview';
import { extractResumeFromRawText } from '../utils/resumeParser';

interface ResumeStudioViewProps {
  resume: ParsedResume | null;
  onSaveResume: (resume: ParsedResume | null) => void;
  onStartCustomInterview: (resume: ParsedResume) => void;
  onOpenInBuilder?: (resume: ParsedResume) => void;
}

export const ResumeStudioView: React.FC<ResumeStudioViewProps> = ({
  resume,
  onSaveResume,
  onStartCustomInterview,
  onOpenInBuilder,
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');
  const [resumeText, setResumeText] = useState<string>('');
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [newSkillInput, setNewSkillInput] = useState<string>('');
  const [isEditingSummary, setIsEditingSummary] = useState<boolean>(false);
  const [summaryInput, setSummaryInput] = useState<string>(resume?.summary || '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle PDF file upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
      setParseError('Please upload a valid PDF document or use the Paste Text tab.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setParseError('PDF file size exceeds 15MB limit. Please upload a smaller file or paste the text.');
      return;
    }

    setIsParsing(true);
    setParseError(null);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = (reader.result as string).split(',')[1];
          const response = await fetch('/api/parse-resume', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              pdfBase64: base64,
              fileName: file.name,
            }),
          });

          if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || 'Failed to parse PDF.');
          }

          const data = await response.json();
          if (data.resume) {
            onSaveResume(data.resume);
            setSummaryInput(data.resume.summary || '');
          } else {
            throw new Error('No structured profile extracted.');
          }
        } catch (err: any) {
          setParseError(err.message || 'Could not parse PDF. Try copying and pasting the text.');
        } finally {
          setIsParsing(false);
        }
      };
      reader.onerror = () => {
        setParseError('Failed to read file on your device.');
        setIsParsing(false);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setParseError(err.message || 'Error processing file.');
      setIsParsing(false);
    }
  };

  // Handle pasted text parse
  const handleParsePastedText = async () => {
    if (!resumeText.trim()) {
      setParseError('Please paste your resume content in the text area.');
      return;
    }

    setIsParsing(true);
    setParseError(null);

    try {
      const response = await fetch('/api/parse-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          fileName: 'pasted-resume.txt',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.resume) {
          onSaveResume(data.resume);
          setSummaryInput(data.resume.summary || '');
          setIsParsing(false);
          return;
        }
      }

      // If server returned non-ok status or empty, fallback cleanly to local parser
      const localData = extractResumeFromRawText(resumeText, 'pasted-resume.txt');
      onSaveResume(localData);
      setSummaryInput(localData.summary || '');
    } catch (err: any) {
      // Local fallback on any network failure
      const localData = extractResumeFromRawText(resumeText, 'pasted-resume.txt');
      onSaveResume(localData);
      setSummaryInput(localData.summary || '');
    } finally {
      setIsParsing(false);
    }
  };

  const handleInsertMayaResume = () => {
    const mayaResume = `Maya Sharma
maya@example.com
San Jose, CA

SUMMARY
Final-year Computer Science student with strong foundations in Python, object-oriented design, RESTful web services, and relational databases. Seeking an entry-level Python Developer role.

TECHNICAL SKILLS
Languages & Frameworks: Python, Flask, Django, RESTful APIs, SQLite, PostgreSQL, SQLAlchemy, Git, Pytest, Docker Basics

PROJECTS
Library Book Management System - Python, Flask, SQLite, SQLAlchemy
- Engineered a complete web application utilizing Flask, SQLite, and SQLAlchemy ORM to manage student book checkout, inventory tracking, and overdue notifications.
- Handled scoped session isolation and database transaction rollbacks for concurrent requests.

Real-Time Weather Analytics Dashboard - Python, Requests, Pandas, REST APIs
- Developed a Python analytics script consuming OpenWeatherMap REST API with caching, calculating 7-day precipitation averages and temperature trends.
- Mastered asynchronous network requests to achieve sub-2-second aggregate polling across 10 cities.

WORK EXPERIENCE
Campus Computing Labs - Peer Programming Assistant & Lab Tutor (Sep 2025 - Present)
- Guided 40+ undergraduate peers through Python algorithms, debugging recursion, and database schema normalization.

EDUCATION
B.S. in Computer Science (Final Year) - State University (Graduating Spring 2026)`;
    setResumeText(mayaResume);
    setParseError(null);
  };

  const handleInsertSampleResume = () => {
    const sample = `Alex Chen
alex.chen@example.com
Seattle, WA

SUMMARY
Full-Stack Software Engineer with 3+ years experience building scalable web architectures, GraphQL APIs, and real-time distributed data pipelines.

TECHNICAL SKILLS
Languages & Frameworks: TypeScript, JavaScript, Python, React, Next.js, Node.js, Express, PostgreSQL, Redis, Docker, AWS, GraphQL

PROJECTS
Real-Time Collaborative Code Editor - React, TypeScript, WebSockets, Node.js
Engineered an operational transformation sync engine supporting 50+ concurrent editors with sub-25ms synchronization latency. Integrated syntax tree AST parsing and Docker sandboxed code execution.

High-Volume Payment Ingestion Service - Python, FastAPI, PostgreSQL, Redis
Architected an idempotent payment webhook processor handling 8M daily requests with 99.99% uptime and zero duplicate transactions using Redis distributed locking.

WORK EXPERIENCE
Software Engineer - CloudScale Technologies (2022 - Present)
- Designed and maintained high-throughput microservices handling 5M daily requests.
- Speared automated testing coverage from 60% to 92% across core services.

EDUCATION
B.S. in Computer Science - University of Washington (2022)`;
    setResumeText(sample);
    setParseError(null);
  };

  // Add / remove skill
  const handleAddSkill = () => {
    if (!newSkillInput.trim() || !resume) return;
    const trimmed = newSkillInput.trim();
    if (!resume.skills.includes(trimmed)) {
      const updated = {
        ...resume,
        skills: [...resume.skills, trimmed],
      };
      onSaveResume(updated);
    }
    setNewSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    if (!resume) return;
    const updated = {
      ...resume,
      skills: resume.skills.filter((s) => s !== skillToRemove),
    };
    onSaveResume(updated);
  };

  // Save summary
  const handleSaveSummary = () => {
    if (!resume) return;
    onSaveResume({
      ...resume,
      summary: summaryInput,
    });
    setIsEditingSummary(false);
  };

  const [isConfirmingDelete, setIsConfirmingDelete] = useState<boolean>(false);

  // Delete resume
  const handleDeleteResume = () => {
    onSaveResume(null);
    setResumeText('');
    setIsConfirmingDelete(false);
  };

  // Quick clipboard paste
  const handlePasteFromClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setResumeText(text);
          setParseError(null);
        }
      }
    } catch {
      // Browser permissions fallback
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-200">
      {/* Intro Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-7 h-7 text-purple-600 dark:text-purple-400" />
            Resume Studio & Project Practice
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Upload your resume to extract real skills and projects. Interviewly tests you on your authentic experience.
          </p>
        </div>

        {resume && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenInBuilder && (
              <button
                type="button"
                onClick={() => onOpenInBuilder(resume)}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>Open in Resume Builder</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onStartCustomInterview(resume)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-purple-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <PlayCircle className="w-4 h-4" />
              <span>Practice With This Resume</span>
            </button>
          </div>
        )}
      </div>

      {parseError && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <strong className="block font-bold">Upload Notice</strong>
            <span>{parseError}</span>
          </div>
        </div>
      )}

      {/* Upload or Parsed Profile */}
      {!resume ? (
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          {/* Tab selector: Upload PDF vs Paste Text */}
          <div className="flex border-b border-slate-100 dark:border-slate-800 gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`pb-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'upload'
                  ? 'border-purple-600 text-purple-600 dark:text-purple-400'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload PDF Document</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('paste')}
              className={`pb-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'paste'
                  ? 'border-purple-600 text-purple-600 dark:text-purple-400'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Paste Resume Text</span>
            </button>
          </div>

          {activeTab === 'upload' ? (
            /* PDF Upload Box */
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileUpload}
                className="hidden"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer border-2 border-dashed border-purple-200 dark:border-purple-900 hover:border-purple-500 dark:hover:border-purple-600 rounded-3xl p-10 text-center space-y-4 bg-purple-50/20 dark:bg-purple-950/10 hover:bg-purple-50/40 dark:hover:bg-purple-950/20 transition-all"
              >
                <div className="w-16 h-16 rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto">
                  {isParsing ? <Loader2 className="w-8 h-8 animate-spin" /> : <UploadCloud className="w-8 h-8" />}
                </div>

                <div className="space-y-1">
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    {isParsing ? 'Parsing Resume Profile...' : 'Click to Browse or Drag PDF Here'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                    Supports standard PDF resumes up to 15MB. We extract your authentic projects, skills,
                    and experience without fabricating qualifications.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isParsing}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-colors"
                >
                  {isParsing ? 'Analyzing...' : 'Select PDF File'}
                </button>
              </div>
            </div>
          ) : (
            /* Paste text box */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="paste-resume-textarea"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-purple-600" />
                  <span>Resume Raw Text</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePasteFromClipboard}
                    className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:text-purple-700 flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors"
                  >
                    <span>Paste Clipboard</span>
                  </button>
                  {resumeText && (
                    <button
                      type="button"
                      onClick={() => setResumeText('')}
                      className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 px-2 py-1"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <textarea
                id="paste-resume-textarea"
                rows={10}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your full resume text here including your skills, work history, projects, and education..."
                className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono leading-relaxed"
              />

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleInsertMayaResume}
                    className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:text-purple-700 hover:underline flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Insert Maya's Python Resume (From Deck)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleInsertSampleResume}
                    className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:underline flex items-center gap-1"
                  >
                    <span>Insert Alex Chen Resume</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleParsePastedText}
                  disabled={isParsing || !resumeText.trim()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all disabled:opacity-50"
                >
                  {isParsing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Extracting Profile...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Parse Profile Information</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Parsed and Editable Resume Profile */
        <div className="space-y-6">
          {/* Top Banner with Delete & Re-upload controls */}
          <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                  Active Resume Linked ({resume.fileName})
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {resume.candidateName || 'Candidate Profile'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onSaveResume(null);
                  setActiveTab('paste');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-purple-200 dark:border-purple-800 text-xs font-semibold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Upload / Paste New</span>
              </button>

              {isConfirmingDelete ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDeleteResume}
                    className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsConfirmingDelete(false)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsConfirmingDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Resume</span>
                </button>
              )}
            </div>
          </div>

          {/* Editable Summary Card */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                Professional Summary
              </h3>
              {!isEditingSummary ? (
                <button
                  type="button"
                  onClick={() => setIsEditingSummary(true)}
                  className="text-xs font-semibold text-purple-600 dark:text-purple-400 flex items-center gap-1"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSaveSummary}
                  className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              )}
            </div>

            {isEditingSummary ? (
              <textarea
                rows={3}
                value={summaryInput}
                onChange={(e) => setSummaryInput(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            ) : (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {resume.summary || 'No summary extracted.'}
              </p>
            )}
          </div>

          {/* Extracted Skills with Add/Remove */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Extracted Skills ({resume.skills.length})
              </h3>
              <span className="text-[11px] text-slate-400">Click &times; to remove or add missing skills</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {resume.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-xs font-semibold text-purple-900 dark:text-purple-200"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="hover:text-rose-600 dark:hover:text-rose-400"
                    aria-label={`Remove ${skill}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            {/* Add skill input */}
            <div className="flex items-center gap-2 max-w-sm pt-2">
              <input
                type="text"
                value={newSkillInput}
                onChange={(e) => setNewSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                placeholder="Add a technology or tool..."
                className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs"
              >
                Add
              </button>
            </div>
          </div>

          {/* Extracted Projects */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              Projects Tested in Interview ({resume.projects.length})
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {resume.projects.map((proj, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {proj.name}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {proj.description}
                  </p>
                  {proj.impact && (
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      Impact: {proj.impact}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1 pt-1">
                    {proj.technologies.map((t) => (
                      <span
                        key={t}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Education & Experience Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Experience */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Work Experience
              </h3>
              <div className="space-y-3">
                {resume.experience.map((exp, idx) => (
                  <div key={idx} className="text-xs space-y-1">
                    <div className="flex justify-between font-bold text-slate-800 dark:text-slate-200">
                      <span>{exp.role}</span>
                      <span className="text-slate-400">{exp.duration}</span>
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">{exp.company}</div>
                    <ul className="list-disc list-inside text-slate-600 dark:text-slate-300 space-y-0.5 pt-1">
                      {exp.highlights.slice(0, 2).map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Education */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                Education
              </h3>
              <div className="space-y-3">
                {resume.education.map((edu, idx) => (
                  <div key={idx} className="text-xs space-y-0.5">
                    <div className="font-bold text-slate-800 dark:text-slate-200">{edu.degree}</div>
                    <div className="text-slate-500 dark:text-slate-400">{edu.institution} • {edu.year}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
