/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { InterviewSetupView } from './components/InterviewSetupView';
import { ActiveInterviewView } from './components/ActiveInterviewView';
import { ResultsView } from './components/ResultsView';
import { ResumeStudioView } from './components/ResumeStudioView';
import { ProgressHistoryView } from './components/ProgressHistoryView';
import { CareerCoachView } from './components/CareerCoachView';
import { LoginView } from './components/LoginView';
import { TrustStoryModal } from './components/TrustStoryModal';
import { ToastContainer, ToastMessage } from './components/Toast';
import { ResumeDashboardView } from './components/resume/ResumeDashboardView';
import { ResumeBuilderView } from './components/resume/ResumeBuilderView';
import { AiResumeToolsView, AiToolTab } from './components/resume/AiResumeToolsView';
import { ResumePreviewModal } from './components/resume/ResumePreviewModal';
import { CoverLetterData, ResumeData, TemplateId } from './types/resume';
import {
  createEmptyResume,
  deleteCoverLetter,
  deleteUserResume,
  duplicateUserResume,
  exportBackupJson,
  fromParsedResume,
  importBackupJson,
  loadCoverLetters,
  loadMayaDemoResume,
  loadUserResumes,
  renameUserResume,
  resetMayaDemoResume,
  saveCoverLetter,
  saveMayaDemoResume,
  toParsedResume,
  upsertUserResume,
} from './services/resumeStorage';
import {
  InterviewConfig,
  InterviewSession,
  ParsedResume,
  UserStats,
  UserProfile,
} from './types/interview';
import {
  loadUserStats,
  saveUserStats,
  loadSavedSessions,
  saveSessionToStorage,
  deleteSessionFromStorage,
  clearAllSessionsFromStorage,
  loadActiveSession,
  saveActiveSession,
  loadResume,
  saveResume,
  getDemoSessions,
  getMayaProfile,
  getMayaResume,
  INITIAL_USER_STATS,
} from './utils/storage';
import {
  calculateOverallSessionScore,
  calculateCategoryBreakdown,
  generatePracticePlan,
  calculateStreak,
} from './utils/interviewRules';

export default function App() {
  const [currentTab, setCurrentTab] = useState<ActiveTab>('resume-dashboard');
  const [stats, setStats] = useState<UserStats>(INITIAL_USER_STATS);
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [activeSession, setActiveSession] = useState<InterviewSession | null>(null);
  const [savedResume, setSavedResume] = useState<ParsedResume | null>(null);
  const [viewingSession, setViewingSession] = useState<InterviewSession | null>(null);
  const [prefillTopic, setPrefillTopic] = useState<{ topic: string; role: string } | null>(null);

  // Resume Builder State
  const [userResumes, setUserResumes] = useState<ResumeData[]>([]);
  const [mayaDemoResume, setMayaDemoResume] = useState<ResumeData>(() => loadMayaDemoResume());
  const [editingResume, setEditingResume] = useState<ResumeData>(() => createEmptyResume('My Resume', 'modern'));
  const [previewingResume, setPreviewingResume] = useState<ResumeData | null>(null);
  const [coverLetters, setCoverLetters] = useState<CoverLetterData[]>([]);
  const [aiToolTab, setAiToolTab] = useState<AiToolTab>('ats');
  const [aiToolResumeId, setAiToolResumeId] = useState<string>('');

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('interviewly_dark') === 'true';
  });
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('interviewly_user_profile_v1');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isTrustModalOpen, setIsTrustModalOpen] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isLoadingSetup, setIsLoadingSetup] = useState<boolean>(false);
  const [aiConfigured, setAiConfigured] = useState<boolean>(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (type: 'success' | 'error' | 'info', message: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Sync dark mode class
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('interviewly_dark', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('interviewly_dark', 'false');
    }
  }, [darkMode]);

  // Scroll to top on navigation tab change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [currentTab]);

  // Initial load
  useEffect(() => {
    const loadedStats = loadUserStats();
    setStats(loadedStats);

    const loadedSessions = loadSavedSessions();
    setSessions(loadedSessions);

    const loadedActive = loadActiveSession();
    if (loadedActive && loadedActive.status === 'in-progress') {
      setActiveSession(loadedActive);
    }

    const loadedResumeData = loadResume();
    if (loadedResumeData) {
      setSavedResume(loadedResumeData);
    }

    const { resumes: loadedResumes, recoveredFromCorruption } = loadUserResumes();
    setUserResumes(loadedResumes);
    if (loadedResumes.length > 0) {
      setEditingResume(loadedResumes[0]);
      setAiToolResumeId(loadedResumes[0].id);
    } else {
      const demo = loadMayaDemoResume();
      setMayaDemoResume(demo);
      setAiToolResumeId(demo.id);
    }
    if (recoveredFromCorruption) {
      addToast('error', 'Detected corrupted local resume storage and recovered safely.');
    }

    setCoverLetters(loadCoverLetters());

    // Check health endpoint
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        setAiConfigured(Boolean(data.aiConfigured));
      })
      .catch(() => {
        setAiConfigured(false);
      });
  }, []);

  const hasDemoData = sessions.some((s) => s.isDemo);

  const handleLoginSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('interviewly_user_profile_v1', JSON.stringify(user));
    } catch {}
    addToast('success', `Signed in as ${user.name}`);
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('interviewly_user_profile_v1');
    } catch {}
    addToast('info', 'You have been signed out.');
  };

  // Maya 1-click persona loader matching presentation deck story
  const handleLoadMayaDemo = () => {
    const maya = getMayaProfile();
    setCurrentUser(maya);
    try {
      localStorage.setItem('interviewly_user_profile_v1', JSON.stringify(maya));
    } catch {}

    const mayaResume = getMayaResume();
    saveResume(mayaResume);
    setSavedResume(mayaResume);

    const demos = getDemoSessions();
    demos.forEach((d) => saveSessionToStorage(d));
    const merged = loadSavedSessions();
    setSessions(merged);

    const newStats: UserStats = {
      ...stats,
      completedInterviews: 3,
      averageScore: 7.2,
      streakDays: 2,
    };
    setStats(newStats);
    saveUserStats(newStats);

    setCurrentTab('dashboard');
    addToast('success', "Loaded Maya's profile (Python Developer • 7 days out • 3 mock sessions)!");
  };

  // Load demo data
  const handleLoadDemoData = () => {
    handleLoadMayaDemo();
  };

  // Clear demo data
  const handleClearDemoData = () => {
    const nonDemos = sessions.filter((s) => !s.isDemo);
    localStorage.setItem('interviewly_sessions_v1', JSON.stringify(nonDemos));
    setSessions(nonDemos);

    const completed = nonDemos.filter((s) => s.status === 'completed');
    const totalScore = completed.reduce((acc, c) => acc + (c.overallScore || 0), 0);
    const avg = completed.length > 0 ? totalScore / completed.length : 0;

    const newStats: UserStats = {
      ...stats,
      completedInterviews: completed.length,
      averageScore: Math.round(avg * 10) / 10,
    };
    setStats(newStats);
    saveUserStats(newStats);

    addToast('info', 'Cleared demo sample data.');
  };

  // Clear all history
  const handleClearAllHistory = () => {
    clearAllSessionsFromStorage();
    setSessions([]);
    const resetStats: UserStats = {
      ...INITIAL_USER_STATS,
      streakDays: stats.streakDays,
    };
    setStats(resetStats);
    saveUserStats(resetStats);
    addToast('info', 'Session history reset.');
  };

  // Start new mock interview
  const handleStartSession = async (config: InterviewConfig) => {
    setIsLoadingSetup(true);
    try {
      const response = await fetch('/api/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobRole: config.jobRole,
          experienceLevel: config.experienceLevel,
          interviewType: config.interviewType,
          difficulty: config.difficulty,
          questionCount: config.questionCount,
          jobDescription: config.jobDescription,
          resumeContext: config.useResume && savedResume ? savedResume : null,
        }),
      });

      if (!response.ok) {
        throw new Error('Server returned an error generating questions.');
      }

      const data = await response.json();
      const generatedQuestions = data.questions || [];

      if (!Array.isArray(generatedQuestions) || generatedQuestions.length === 0) {
        throw new Error('No questions returned. Please retry.');
      }

      const newSession: InterviewSession = {
        id: `session-${Date.now()}`,
        title: `${config.jobRole} Mock Interview`,
        config,
        status: 'in-progress',
        currentQuestionIndex: 0,
        createdAt: new Date().toISOString(),
        questions: generatedQuestions.map((q: any) => ({
          question: q,
          timeSpentSeconds: 0,
        })),
        isDemo: Boolean(data.isDemo),
      };

      setActiveSession(newSession);
      saveActiveSession(newSession);
      saveSessionToStorage(newSession);
      setCurrentTab('active-interview');
      addToast('success', `Generated ${newSession.questions.length} interview questions. Good luck!`);
    } catch (err: any) {
      console.error('Failed to launch session', err);
      addToast('error', err.message || 'Could not launch interview. Please try again.');
      throw err;
    } finally {
      setIsLoadingSetup(false);
    }
  };

  // Update active session
  const handleUpdateActiveSession = (updated: InterviewSession) => {
    setActiveSession(updated);
    saveActiveSession(updated);
    saveSessionToStorage(updated);
  };

  // Finish active session
  const handleFinishSession = (completedSession: InterviewSession) => {
    const overallScore = calculateOverallSessionScore(completedSession.questions);
    const categoryScores = calculateCategoryBreakdown(completedSession.questions);
    const practicePlan = generatePracticePlan(categoryScores, completedSession.config.jobRole);

    const finalized: InterviewSession = {
      ...completedSession,
      status: 'completed',
      completedAt: new Date().toISOString(),
      overallScore,
      categoryScores,
      practicePlan,
    };

    // Update streak and statistics
    const streakResult = calculateStreak(stats.lastPracticedDate, stats.streakDays);
    const updatedSessions = [finalized, ...sessions.filter((s) => s.id !== finalized.id)];
    setSessions(updatedSessions);
    saveSessionToStorage(finalized);

    const completed = updatedSessions.filter((s) => s.status === 'completed');
    const totalScore = completed.reduce((acc, c) => acc + (c.overallScore || 0), 0);
    const avgScore = completed.length > 0 ? totalScore / completed.length : 0;

    const newStats: UserStats = {
      ...stats,
      completedInterviews: completed.length,
      averageScore: Math.round(avgScore * 10) / 10,
      streakDays: streakResult.streakDays,
      lastPracticedDate: streakResult.updatedDate,
      totalQuestionsAnswered: stats.totalQuestionsAnswered + completedSession.questions.length,
    };

    setStats(newStats);
    saveUserStats(newStats);
    setActiveSession(null);
    saveActiveSession(null);
    setViewingSession(finalized);
    setCurrentTab('results');
    addToast('success', 'Mock interview completed! Report generated.');
  };

  // End early
  const handleEndEarly = () => {
    if (!activeSession) return;
    if (window.confirm('Do you want to end this interview session early and review what you answered so far?')) {
      handleFinishSession(activeSession);
    }
  };

  // Save parsed resume
  const handleSaveResume = (resume: ParsedResume | null) => {
    setSavedResume(resume);
    saveResume(resume);
    if (resume) {
      addToast('success', `Resume parsed: ${resume.skills.length} skills & ${resume.projects.length} projects extracted.`);
    } else {
      addToast('info', 'Resume profile deleted.');
    }
  };

  // Start interview from topic card
  const handleStartTopicMock = (topic: string, role: string) => {
    setPrefillTopic({ topic, role });
    setCurrentTab('setup');
  };

  // Select session for results review
  const handleSelectSession = (session: InterviewSession) => {
    setViewingSession(session);
    setCurrentTab('results');
  };

  // Resume Builder handlers
  const handleCreateBuilderResume = (name: string, templateId: TemplateId) => {
    const created = createEmptyResume(name, templateId);
    const updatedList = upsertUserResume(created);
    setUserResumes(updatedList);
    setEditingResume(created);
    setAiToolResumeId(created.id);
    setCurrentTab('resume-builder');
    addToast('success', `Created "${created.name}".`);
  };

  const handleSaveBuilderResume = (updated: ResumeData) => {
    if (updated.isDemo) {
      saveMayaDemoResume(updated);
      setMayaDemoResume(updated);
      setEditingResume(updated);
      return;
    }
    const nextList = upsertUserResume(updated);
    setUserResumes(nextList);
    setEditingResume(updated);
    setAiToolResumeId(updated.id);
  };

  const handleDuplicateBuilderResume = (source: ResumeData) => {
    const copy = duplicateUserResume(source);
    const { resumes } = loadUserResumes();
    setUserResumes(resumes);
    addToast('success', `Duplicated as "${copy.name}".`);
  };

  const handleRenameBuilderResume = (id: string, newName: string) => {
    const nextList = renameUserResume(id, newName);
    setUserResumes(nextList);
    if (editingResume.id === id) {
      setEditingResume((prev) => ({ ...prev, name: newName.trim() || prev.name }));
    }
    addToast('success', 'Resume renamed.');
  };

  const handleDeleteBuilderResume = (id: string) => {
    const nextList = deleteUserResume(id);
    setUserResumes(nextList);
    if (editingResume.id === id) {
      setEditingResume(nextList[0] || createEmptyResume('Untitled Resume', 'modern'));
    }
    addToast('info', 'Resume deleted.');
  };

  const handleChangePreviewTemplate = (resumeId: string, templateId: TemplateId) => {
    const target = userResumes.find((r) => r.id === resumeId);
    if (!target) return;
    const updated = { ...target, templateId, updatedAt: new Date().toISOString() };
    const nextList = upsertUserResume(updated);
    setUserResumes(nextList);
    setPreviewingResume(updated);
    if (editingResume.id === resumeId) {
      setEditingResume(updated);
    }
    addToast('info', 'Template switched cleanly without modifying content.');
  };

  const handleExportBackup = () => {
    const bundle = exportBackupJson();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resume-builder-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    addToast('success', `Exported ${bundle.resumes.length} resumes and ${bundle.coverLetters.length} cover letters.`);
  };

  const handleImportBackup = (jsonText: string) => {
    const res = importBackupJson(jsonText);
    setUserResumes(res.resumes);
    setCoverLetters(res.coverLetters);
    if (res.resumes.length > 0) {
      setEditingResume(res.resumes[0]);
      setAiToolResumeId(res.resumes[0].id);
    }
    addToast(
      'success',
      `Imported ${res.resumesImported} resume(s) and ${res.coverLettersImported} cover letter(s).`
    );
  };

  const handleCloneMayaToUser = () => {
    const cloned = duplicateUserResume(mayaDemoResume, 'Maya Python Resume (My Copy)');
    const { resumes } = loadUserResumes();
    setUserResumes(resumes);
    setEditingResume(cloned);
    setAiToolResumeId(cloned.id);
    setCurrentTab('resume-builder');
    addToast('success', 'Copied Maya’s template into your personal resumes.');
  };

  const handleResetMayaBuilderDemo = () => {
    const fresh = resetMayaDemoResume();
    setMayaDemoResume(fresh);
    if (editingResume.isDemo) {
      setEditingResume(fresh);
    }
    addToast('info', 'Reset Maya demo resume to original state.');
  };

  const handleUseResumeInMockInterview = (resume: ResumeData) => {
    const parsed = toParsedResume(resume);
    saveResume(parsed);
    setSavedResume(parsed);
    setCurrentTab('setup');
    addToast('info', `Linked "${resume.name}" to your next mock interview.`);
  };

  const activeAiResume: ResumeData =
    userResumes.find((r) => r.id === aiToolResumeId) ||
    (mayaDemoResume.id === aiToolResumeId ? mayaDemoResume : userResumes[0] || mayaDemoResume);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Toast Notification Layer */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />

      {/* Navigation Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={(tab) => {
          if (tab === 'active-interview' && !activeSession) {
            addToast('info', 'No active interview in progress. Set up a new session below.');
            setCurrentTab('setup');
            return;
          }
          setCurrentTab(tab);
        }}
        hasActiveSession={Boolean(activeSession && activeSession.status === 'in-progress')}
        streakDays={stats.streakDays}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        aiConfigured={aiConfigured}
        currentUser={currentUser}
        onSignOut={handleSignOut}
        onOpenTrustStory={() => setIsTrustModalOpen(true)}
      />

      {/* Main Content Area */}
      <div className="lg:pl-72 flex-1 flex flex-col min-w-0">
        <Header
          currentTab={currentTab}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onTabChange={setCurrentTab}
          hasActiveSession={Boolean(activeSession && activeSession.status === 'in-progress')}
          streakDays={stats.streakDays}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode(!darkMode)}
          aiConfigured={aiConfigured}
          currentUser={currentUser}
          onOpenTrustStory={() => setIsTrustModalOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {currentTab === 'resume-dashboard' && (
            <ResumeDashboardView
              resumes={userResumes}
              coverLetters={coverLetters}
              mayaDemoResume={mayaDemoResume}
              onCreateResume={handleCreateBuilderResume}
              onEditResume={(res) => {
                setEditingResume(res);
                setCurrentTab('resume-builder');
              }}
              onPreviewResume={(res) => setPreviewingResume(res)}
              onDuplicateResume={handleDuplicateBuilderResume}
              onRenameResume={handleRenameBuilderResume}
              onDeleteResume={handleDeleteBuilderResume}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onOpenAiTool={(tool, res) => {
                setAiToolTab(tool);
                if (res) setAiToolResumeId(res.id);
                setCurrentTab('ai-tools');
              }}
              onOpenMayaDemo={() => {
                setEditingResume(mayaDemoResume);
                setCurrentTab('resume-builder');
              }}
              onCloneMayaToUser={handleCloneMayaToUser}
              onResetMayaDemo={handleResetMayaBuilderDemo}
              onUseInMockInterview={handleUseResumeInMockInterview}
              onNotify={addToast}
            />
          )}

          {currentTab === 'resume-builder' && (
            <ResumeBuilderView
              resume={editingResume}
              onSaveResume={handleSaveBuilderResume}
              onOpenAiTools={(tab = 'ats') => {
                setAiToolTab(tab);
                setAiToolResumeId(editingResume.id);
                setCurrentTab('ai-tools');
              }}
              onNotify={addToast}
              onResetMayaDemo={handleResetMayaBuilderDemo}
            />
          )}

          {currentTab === 'ai-tools' && (
            <AiResumeToolsView
              initialTab={aiToolTab}
              resumes={userResumes}
              selectedResume={activeAiResume}
              coverLetters={coverLetters}
              onSelectResumeId={(id) => setAiToolResumeId(id)}
              onApplySummaryToResume={(resumeId, newSummary) => {
                if (resumeId === mayaDemoResume.id) {
                  const updated = { ...mayaDemoResume, summary: newSummary, updatedAt: new Date().toISOString() };
                  saveMayaDemoResume(updated);
                  setMayaDemoResume(updated);
                  if (editingResume.id === resumeId) setEditingResume(updated);
                } else {
                  const target = userResumes.find((r) => r.id === resumeId);
                  if (target) {
                    const updated = { ...target, summary: newSummary };
                    const nextList = upsertUserResume(updated);
                    setUserResumes(nextList);
                    if (editingResume.id === resumeId) setEditingResume(updated);
                  }
                }
                addToast('success', 'Updated resume summary.');
              }}
              onSaveCoverLetter={(letter) => setCoverLetters(saveCoverLetter(letter))}
              onDeleteCoverLetter={(id) => {
                setCoverLetters(deleteCoverLetter(id));
                addToast('info', 'Cover letter deleted.');
              }}
              onNotify={addToast}
            />
          )}

          {currentTab === 'dashboard' && (
            <DashboardView
              stats={stats}
              recentSessions={sessions}
              onTabChange={setCurrentTab}
              onSelectSession={handleSelectSession}
              onStartTopicMock={handleStartTopicMock}
              onLoadDemoData={handleLoadDemoData}
              onClearDemoData={handleClearDemoData}
              hasDemoData={hasDemoData}
              currentUser={currentUser}
            />
          )}

          {currentTab === 'setup' && (
            <InterviewSetupView
              onStartSession={handleStartSession}
              savedResume={savedResume}
              onNavigateToResume={() => setCurrentTab('resume')}
              isLoading={isLoadingSetup}
              prefillTopic={prefillTopic}
            />
          )}

          {currentTab === 'active-interview' && activeSession && (
            <ActiveInterviewView
              session={activeSession}
              onUpdateSession={handleUpdateActiveSession}
              onFinishSession={handleFinishSession}
              onEndEarly={handleEndEarly}
            />
          )}

          {currentTab === 'results' && (
            <ResultsView
              session={viewingSession || activeSession || sessions[0] || getDemoSessions()[0]}
              onRetake={() => setCurrentTab('setup')}
              onNavigateTab={setCurrentTab}
            />
          )}

          {currentTab === 'resume' && (
            <ResumeStudioView
              resume={savedResume}
              onSaveResume={handleSaveResume}
              onStartCustomInterview={(resume) => {
                setCurrentTab('setup');
                addToast('info', 'Configuring interview tailored to your resume projects.');
              }}
              onOpenInBuilder={(parsed) => {
                const imported = fromParsedResume(parsed, 'modern');
                const nextList = upsertUserResume(imported);
                setUserResumes(nextList);
                setEditingResume(imported);
                setAiToolResumeId(imported.id);
                setCurrentTab('resume-builder');
                addToast('success', `Imported "${imported.name}" into the Resume Builder.`);
              }}
            />
          )}

          {currentTab === 'progress' && (
            <ProgressHistoryView
              stats={stats}
              sessions={sessions}
              onSelectSession={handleSelectSession}
              onClearHistory={handleClearAllHistory}
            />
          )}

          {currentTab === 'coach' && (
            <CareerCoachView
              defaultRole={activeSession?.config.jobRole || sessions[0]?.config.jobRole || 'Software Developer'}
            />
          )}

          {currentTab === 'login' && (
            <LoginView
              currentUser={currentUser}
              onLoginSuccess={handleLoginSuccess}
              onNavigateTab={setCurrentTab}
              onLoadMayaDemo={handleLoadMayaDemo}
            />
          )}
        </main>
      </div>

      {/* Trust & Safety & Team Story Modal */}
      <TrustStoryModal
        isOpen={isTrustModalOpen}
        onClose={() => setIsTrustModalOpen(false)}
        onLoadMayaDemo={handleLoadMayaDemo}
      />

      {/* Resume A4 Preview Modal */}
      <ResumePreviewModal
        resume={previewingResume}
        onClose={() => setPreviewingResume(null)}
        onEdit={(res) => {
          setEditingResume(res);
          setCurrentTab('resume-builder');
        }}
        onChangeTemplate={handleChangePreviewTemplate}
        onNotify={addToast}
      />
    </div>
  );
}
