import React, { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  Lightbulb,
  Mic,
  MicOff,
  Send,
  SkipForward,
  Pause,
  Play,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Sparkles,
  HelpCircle,
  Clock,
  Layers,
  StopCircle,
  Award,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  AlertCircle,
  Loader2,
  ArrowRight,
  Check,
} from 'lucide-react';
import {
  AnswerEvaluation,
  InterviewQuestion,
  InterviewSession,
  SessionQuestionRecord,
} from '../types/interview';
import { formatTime, calculateRubricScore } from '../utils/interviewRules';

interface ActiveInterviewViewProps {
  session: InterviewSession;
  onUpdateSession: (updatedSession: InterviewSession) => void;
  onFinishSession: (completedSession: InterviewSession) => void;
  onEndEarly: () => void;
}

export const ActiveInterviewView: React.FC<ActiveInterviewViewProps> = ({
  session,
  onUpdateSession,
  onFinishSession,
  onEndEarly,
}) => {
  const currentIndex = session.currentQuestionIndex;
  const currentRecord = session.questions[currentIndex];
  const currentQuestion = currentRecord?.question;

  // Local state
  const [answerText, setAnswerText] = useState<string>(currentRecord?.userAnswer || '');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(currentRecord?.hintUsed || false);
  const [isTimerPaused, setIsTimerPaused] = useState<boolean>(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(
    session.config.timeLimitPerQuestionSeconds || 180
  );
  const [timeSpent, setTimeSpent] = useState<number>(currentRecord?.timeSpentSeconds || 0);
  const [isSpeakingQuestion, setIsSpeakingQuestion] = useState<boolean>(false);

  // Microphone / Audio Capture & Speech-to-Text State
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [micPermissionDenied, setMicPermissionDenied] = useState<boolean>(false);
  const [micSupported, setMicSupported] = useState<boolean>(true);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<any>(null);
  const audioMimeTypeRef = useRef<string>('audio/webm');
  const recognitionRef = useRef<any>(null);

  // Follow-up interaction state
  const [generatingFollowUp, setGeneratingFollowUp] = useState<boolean>(false);
  const [followUpAnswer, setFollowUpAnswer] = useState<string>('');
  const [isSubmittingFollowUp, setIsSubmittingFollowUp] = useState<boolean>(false);

  // Show model answer accordion
  const [showModelAnswer, setShowModelAnswer] = useState<boolean>(false);

  // Reset state when moving between questions
  useEffect(() => {
    if (currentRecord) {
      setAnswerText(currentRecord.userAnswer || '');
      setShowHint(Boolean(currentRecord.hintUsed));
      setTimeSpent(currentRecord.timeSpentSeconds || 0);
      setSecondsRemaining(
        Math.max(10, (session.config.timeLimitPerQuestionSeconds || 180) - (currentRecord.timeSpentSeconds || 0))
      );
      setShowModelAnswer(false);
      setFollowUpAnswer('');
      setSpeechNotice(null);
    }
  }, [currentIndex]);

  // Per-question timer countdown
  useEffect(() => {
    if (!session.config.timerEnabled || isTimerPaused || currentRecord?.evaluation) {
      return;
    }

    const timer = setInterval(() => {
      setTimeSpent((prev) => {
        const nextSpent = prev + 1;
        return nextSpent;
      });

      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [session.config.timerEnabled, isTimerPaused, currentRecord?.evaluation]);

  // Cleanup media recording on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
    };
  }, []);

  // Text-To-Speech (Read Aloud)
  const handleToggleSpeak = () => {
    if (!('speechSynthesis' in window)) return;

    if (isSpeakingQuestion) {
      window.speechSynthesis.cancel();
      setIsSpeakingQuestion(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentQuestion.questionText);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    utterance.onend = () => setIsSpeakingQuestion(false);
    utterance.onerror = () => setIsSpeakingQuestion(false);

    setIsSpeakingQuestion(true);
    window.speechSynthesis.speak(utterance);
  };

  // Convert Blob to Base64
  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  // Start microphone recording with permissions handling
  const handleStartRecording = async () => {
    setMicPermissionDenied(false);
    setSpeechNotice(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicSupported(false);
      setMicPermissionDenied(true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      // Determine supported container format
      let mimeType = 'audio/webm';
      if (typeof MediaRecorder !== 'undefined') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/webm')) {
          mimeType = 'audio/webm';
        } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
          mimeType = 'audio/ogg;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        }
      }
      audioMimeTypeRef.current = mimeType;

      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType });
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250); // Slice every 250ms

      setIsRecording(true);
      setAudioDuration(0);

      // Start duration counter
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = setInterval(() => {
        setAudioDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.warn('Microphone permission or hardware error:', err);
      setMicPermissionDenied(true);
      setIsRecording(false);
    }
  };

  // Stop recording and send audio to Speech-to-Text API
  const handleStopRecording = async (cancelled = false) => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    setIsRecording(false);

    if (cancelled) {
      audioChunksRef.current = [];
      return;
    }

    // Wait a brief tick for the final chunks to be captured
    await new Promise((resolve) => setTimeout(resolve, 150));

    if (audioChunksRef.current.length === 0) {
      return;
    }

    const audioBlob = new Blob(audioChunksRef.current, {
      type: audioMimeTypeRef.current,
    });
    audioChunksRef.current = [];

    // Send audio to speech-to-text API
    setIsTranscribing(true);
    setSpeechNotice('Transcribing audio with Speech-to-Text API...');

    try {
      const audioBase64 = await blobToBase64(audioBlob);

      const response = await fetch('/api/transcribe-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: audioMimeTypeRef.current,
          questionContext: currentQuestion.questionText,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();
      if (data.transcript && data.transcript.trim()) {
        const transcriptText = data.transcript.trim();
        setAnswerText((prev) => {
          const separator = prev && !prev.endsWith(' ') ? ' ' : '';
          return `${prev}${separator}${transcriptText}`;
        });
        setSpeechNotice('Speech successfully transcribed!');
        setTimeout(() => setSpeechNotice(null), 3500);
      } else {
        setSpeechNotice('No speech detected. Please speak clearly or type.');
        setTimeout(() => setSpeechNotice(null), 3500);
      }
    } catch (err: any) {
      console.warn('Speech-to-text API call failed:', err);
      setSpeechNotice('Speech-to-text processing failed. Please type your response.');
      setTimeout(() => setSpeechNotice(null), 4000);
    } finally {
      setIsTranscribing(false);
    }
  };

  // Submit Answer for AI Evaluation
  const handleSubmitAnswer = async () => {
    if (!answerText.trim() || isSubmitting) return;

    // Stop recording and speaking
    if (isRecording) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsRecording(false);
    }
    if (isSpeakingQuestion) {
      window.speechSynthesis.cancel();
      setIsSpeakingQuestion(false);
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/evaluate-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionText: currentQuestion.questionText,
          category: currentQuestion.category,
          userAnswer: answerText,
          jobRole: session.config.jobRole,
          experienceLevel: session.config.experienceLevel,
          questionId: currentQuestion.id,
          keyConcepts: currentQuestion.keyConcepts,
        }),
      });

      const evaluation: AnswerEvaluation = await response.json();

      // Update question record in session
      const updatedQuestions = [...session.questions];
      updatedQuestions[currentIndex] = {
        ...currentRecord,
        userAnswer: answerText,
        timeSpentSeconds: timeSpent,
        hintUsed: showHint,
        evaluation,
      };

      const updatedSession: InterviewSession = {
        ...session,
        questions: updatedQuestions,
      };

      onUpdateSession(updatedSession);
    } catch (err) {
      console.error('Evaluation failed:', err);
      // Fallback local evaluation if network drops
      const fallbackEval: AnswerEvaluation = {
        questionId: currentQuestion.id,
        overallScore: 7.5,
        rubric: { relevance: 8, correctness: 7, clarity: 8, completeness: 7 },
        strengths: ['Addressed the main intent of the prompt with good clarity.'],
        gaps: ['Could expand on failure recovery and quantifiable production metrics.'],
        suggestions: ['Ground answers with specific frameworks, algorithms, or tools used.'],
        strongerExample: 'A comprehensive answer specifies the core mechanism, tradeoffs, and a production metric.',
        briefExplanation: 'Solid communication and domain grasp.',
        evaluatedAt: new Date().toISOString(),
      };

      const updatedQuestions = [...session.questions];
      updatedQuestions[currentIndex] = {
        ...currentRecord,
        userAnswer: answerText,
        timeSpentSeconds: timeSpent,
        hintUsed: showHint,
        evaluation: fallbackEval,
      };

      onUpdateSession({
        ...session,
        questions: updatedQuestions,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Skip question
  const handleSkipQuestion = () => {
    const updatedQuestions = [...session.questions];
    updatedQuestions[currentIndex] = {
      ...currentRecord,
      userAnswer: answerText || '(Skipped question)',
      skipped: true,
      timeSpentSeconds: timeSpent,
    };

    const nextIndex = currentIndex + 1;
    if (nextIndex < session.questions.length) {
      onUpdateSession({
        ...session,
        currentQuestionIndex: nextIndex,
        questions: updatedQuestions,
      });
    } else {
      onFinishSession({
        ...session,
        status: 'completed',
        completedAt: new Date().toISOString(),
        questions: updatedQuestions,
      });
    }
  };

  // Generate Follow-up probe
  const handleRequestFollowUp = async () => {
    if (currentRecord.followUpQuestion || generatingFollowUp) return;

    setGeneratingFollowUp(true);
    try {
      const response = await fetch('/api/generate-followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionText: currentQuestion.questionText,
          userAnswer: currentRecord.userAnswer,
          jobRole: session.config.jobRole,
          category: currentQuestion.category,
        }),
      });

      const data = await response.json();
      if (data?.followUp) {
        const updatedQuestions = [...session.questions];
        updatedQuestions[currentIndex] = {
          ...currentRecord,
          followUpQuestion: {
            id: data.followUp.id || `fu-${Date.now()}`,
            questionNumber: currentQuestion.questionNumber,
            questionText: data.followUp.questionText,
            category: currentQuestion.category,
            difficulty: currentQuestion.difficulty,
            hint: data.followUp.hint || 'Think about scale and resilience.',
            keyConcepts: data.followUp.keyConcepts || [],
            isFollowUp: true,
            parentQuestionId: currentQuestion.id,
          },
        };
        onUpdateSession({
          ...session,
          questions: updatedQuestions,
        });
      }
    } catch (e) {
      console.error('Failed to get follow up', e);
    } finally {
      setGeneratingFollowUp(false);
    }
  };

  // Submit Follow-up answer
  const handleSubmitFollowUp = async () => {
    if (!followUpAnswer.trim() || isSubmittingFollowUp || !currentRecord.followUpQuestion) return;

    setIsSubmittingFollowUp(true);
    try {
      const response = await fetch('/api/evaluate-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionText: currentRecord.followUpQuestion.questionText,
          category: currentQuestion.category,
          userAnswer: followUpAnswer,
          jobRole: session.config.jobRole,
          experienceLevel: session.config.experienceLevel,
          questionId: currentRecord.followUpQuestion.id,
          keyConcepts: currentRecord.followUpQuestion.keyConcepts,
        }),
      });

      const evaluation: AnswerEvaluation = await response.json();
      const updatedQuestions = [...session.questions];
      updatedQuestions[currentIndex] = {
        ...currentRecord,
        followUpAnswer,
        followUpEvaluation: evaluation,
      };

      onUpdateSession({
        ...session,
        questions: updatedQuestions,
      });
    } catch (e) {
      console.error('Follow-up evaluation error', e);
    } finally {
      setIsSubmittingFollowUp(false);
    }
  };

  // Next Question or Finish
  const handleNext = () => {
    const nextIndex = currentIndex + 1;
    if (nextIndex < session.questions.length) {
      onUpdateSession({
        ...session,
        currentQuestionIndex: nextIndex,
      });
    } else {
      onFinishSession({
        ...session,
        status: 'completed',
        completedAt: new Date().toISOString(),
      });
    }
  };

  const progressPercent = Math.round(((currentIndex + 1) / session.questions.length) * 100);
  const evaluation = currentRecord?.evaluation;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Top Header Bar: Progress & Timer */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Question Counter & Progress */}
        <div className="space-y-1.5 flex-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>
              Question <strong className="text-slate-900 dark:text-white">{currentIndex + 1}</strong> of {session.questions.length}
            </span>
            <span>{progressPercent}% Complete</span>
          </div>

          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Timer controls & End early button */}
        <div className="flex items-center gap-3 shrink-0">
          {session.config.timerEnabled && !evaluation && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Clock className={`w-4 h-4 ${secondsRemaining < 30 ? 'text-rose-500 animate-pulse' : 'text-purple-600 dark:text-purple-400'}`} />
              <span className={secondsRemaining < 30 ? 'text-rose-600 dark:text-rose-400' : ''}>
                {formatTime(secondsRemaining)}
              </span>

              <button
                type="button"
                onClick={() => setIsTimerPaused(!isTimerPaused)}
                className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500"
                aria-label={isTimerPaused ? 'Resume timer' : 'Pause timer'}
              >
                {isTimerPaused ? <Play className="w-3.5 h-3.5 text-emerald-500" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onEndEarly}
            className="text-xs font-semibold text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 px-3 py-1.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          >
            End Early
          </button>
        </div>
      </div>

      {/* Main Question Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        {/* Badges & Audio controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
              {currentQuestion.category}
            </span>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {currentQuestion.difficulty}
            </span>
            {currentRecord.skipped && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                Skipped
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Repeat question aloud (Slide 7: Repeat) */}
            <button
              type="button"
              onClick={handleToggleSpeak}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                isSpeakingQuestion
                  ? 'bg-purple-600 border-purple-600 text-white animate-pulse'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
              aria-label={isSpeakingQuestion ? 'Stop repeating question' : 'Repeat question aloud'}
            >
              {isSpeakingQuestion ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{isSpeakingQuestion ? 'Repeating...' : 'Repeat'}</span>
            </button>

            {/* Request hint (Slide 7: Hint) */}
            {!evaluation && (
              <button
                type="button"
                onClick={() => setShowHint(!showHint)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                  showHint
                    ? 'bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                aria-label="Request answer hint"
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
              </button>
            )}

            {/* Skip (Slide 7: Skip) */}
            {!evaluation && (
              <button
                type="button"
                onClick={handleSkipQuestion}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Skip to next question"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Skip</span>
              </button>
            )}
          </div>
        </div>

        {/* Question Text */}
        <div className="space-y-3">
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-snug">
            {currentQuestion.questionText}
          </h3>

          {/* Hint Disclosure */}
          {showHint && currentQuestion.hint && (
            <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200 text-xs sm:text-sm flex items-start gap-3 animate-in fade-in duration-150">
              <Lightbulb className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold">Interviewer Guidance Hint:</strong>
                <p className="mt-0.5">{currentQuestion.hint}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Answer Workspace Area */}
      {!evaluation ? (
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <label htmlFor="interview-answer" className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              Your Interview Response
            </label>

            <span className="text-xs text-slate-400">
              {answerText.trim() ? `${answerText.trim().split(/\s+/).length} words` : 'Waiting for answer'}
            </span>
          </div>

          {/* Mic warning banner if denied */}
          {micPermissionDenied && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold">Microphone Permission Blocked</strong>
                  <span>
                    To answer by voice, please click the lock/camera icon in your browser address bar and set Microphone to "Allow". You can also type your answer below.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleStartRecording}
                className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-200 dark:bg-amber-900 hover:bg-amber-300 font-bold text-amber-900 dark:text-amber-100 transition-colors"
              >
                Retry Mic
              </button>
            </div>
          )}

          {/* Speech transcription feedback notice */}
          {speechNotice && (
            <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs text-purple-900 dark:text-purple-200 flex items-center gap-2 animate-in fade-in">
              <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
              <span>{speechNotice}</span>
            </div>
          )}

          {/* Textarea */}
          <div className="relative">
            <textarea
              id="interview-answer"
              rows={6}
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="Type your response here or click 'Record Voice Answer' to speak naturally... (Take a moment to structure your thoughts)"
              className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 leading-relaxed font-sans"
            />

            {/* Recording wave overlay */}
            {isRecording && (
              <div className="absolute top-3 right-3 flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-600 text-white text-xs font-bold shadow-md animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
                <span>Recording {formatTime(audioDuration)}</span>
              </div>
            )}
          </div>

          {/* Controls row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              {/* Mic / Speech-to-Text Button Controls */}
              {isRecording ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStopRecording(false)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md transition-all animate-bounce"
                    aria-label="Stop recording and transcribe speech"
                  >
                    <StopCircle className="w-4 h-4" />
                    <span>Stop & Transcribe ({formatTime(audioDuration)})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStopRecording(true)}
                    className="px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              ) : isTranscribing ? (
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 border border-purple-300 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-xs font-bold">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Transcribing with Speech-to-Text API...</span>
                </div>
              ) : (
                micSupported && (
                  <button
                    type="button"
                    onClick={handleStartRecording}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-purple-300 hover:bg-purple-50/50 dark:hover:bg-purple-950/30 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all"
                    aria-label="Use microphone to record voice response"
                  >
                    <Mic className="w-4 h-4 text-purple-600" />
                    <span>Use microphone</span>
                  </button>
                )
              )}

              {/* Clear answer */}
              {answerText.trim() && !isRecording && (
                <button
                  type="button"
                  onClick={() => setAnswerText('')}
                  className="px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleSkipQuestion}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Skip Question
              </button>

              <button
                type="button"
                onClick={handleSubmitAnswer}
                disabled={!answerText.trim() || isSubmitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-purple-600/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Evaluating with AI...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit Answer</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Rubric Evaluation Feedback Card */
        <div className="space-y-6 animate-in slide-in-from-bottom-3 duration-200">
          <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md space-y-6">
            {/* Header: Score & Brief overview */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Evaluation Completed</span>
                </div>
                <h4 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Answer Feedback & Scoring
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {evaluation.briefExplanation}
                </p>
              </div>

              {/* Score pill */}
              <div className="flex items-center gap-3">
                <div className="px-5 py-3 rounded-2xl bg-gradient-to-br from-indigo-900 to-purple-800 text-white text-center shadow-lg shadow-purple-900/20">
                  <span className="block text-3xl font-black tracking-tight leading-none">
                    {evaluation.overallScore.toFixed(1)}
                  </span>
                  <span className="text-[10px] font-bold text-purple-200 uppercase tracking-widest">
                    Score / 10
                  </span>
                </div>
              </div>
            </div>

            {/* 4 Rubric Criteria breakdown */}
            <div className="space-y-3">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Evaluation Rubric Breakdown
              </h5>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Relevance', val: evaluation.rubric.relevance, max: 10 },
                  { label: 'Correctness', val: evaluation.rubric.correctness, max: 10 },
                  { label: 'Clarity', val: evaluation.rubric.clarity, max: 10 },
                  { label: 'Completeness', val: evaluation.rubric.completeness, max: 10 },
                ].map((item) => (
                  <div key={item.label} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-600 dark:text-slate-400">{item.label}</span>
                      <span className="text-slate-900 dark:text-white font-bold">{item.val}/10</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full bg-purple-600 rounded-full"
                        style={{ width: `${(item.val / item.max) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Strengths & Gaps side-by-side (Slide 8: Did well & Missing) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Did well */}
              <div className="p-5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60 space-y-2.5">
                <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  Did well
                </h5>
                <ul className="space-y-1.5 text-xs sm:text-sm text-emerald-950 dark:text-emerald-100">
                  {evaluation.strengths.map((str, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Missing */}
              <div className="p-5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/60 space-y-2.5">
                <h5 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Missing
                </h5>
                <ul className="space-y-1.5 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
                  {evaluation.gaps.map((gap, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" />
                      <span>{gap}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Fairness notice banner (Slide 8 & Trust Pillars) */}
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
              <span>
                <strong>Fairness Commitment:</strong> Content-only evaluation. No personality, emotion, or accent inference.
              </span>
            </div>

            {/* Improvement Suggestions */}
            {evaluation.suggestions.length > 0 && (
              <div className="p-5 rounded-2xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-900/60 space-y-2">
                <h5 className="text-xs font-bold uppercase tracking-wider text-purple-800 dark:text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  Actionable Next-Time Adjustments
                </h5>
                <ul className="space-y-1 text-xs sm:text-sm text-purple-950 dark:text-purple-100">
                  {evaluation.suggestions.map((sug, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-500 mt-2 shrink-0" />
                      <span>{sug}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* STAR Breakdown if present */}
            {evaluation.starFeedback && (
              <div className="p-5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-indigo-600" />
                    STAR Method Guidance
                  </h5>
                  <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    STAR Score: {evaluation.starFeedback.score}/10
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {evaluation.starFeedback.situation && (
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-100 dark:border-indigo-800">
                      <strong className="text-indigo-600 dark:text-indigo-400 block font-bold">Situation:</strong>
                      <span className="text-slate-700 dark:text-slate-300">{evaluation.starFeedback.situation}</span>
                    </div>
                  )}
                  {evaluation.starFeedback.task && (
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-100 dark:border-indigo-800">
                      <strong className="text-indigo-600 dark:text-indigo-400 block font-bold">Task:</strong>
                      <span className="text-slate-700 dark:text-slate-300">{evaluation.starFeedback.task}</span>
                    </div>
                  )}
                  {evaluation.starFeedback.action && (
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-100 dark:border-indigo-800">
                      <strong className="text-indigo-600 dark:text-indigo-400 block font-bold">Action:</strong>
                      <span className="text-slate-700 dark:text-slate-300">{evaluation.starFeedback.action}</span>
                    </div>
                  )}
                  {evaluation.starFeedback.result && (
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-100 dark:border-indigo-800">
                      <strong className="text-indigo-600 dark:text-indigo-400 block font-bold">Result:</strong>
                      <span className="text-slate-700 dark:text-slate-300">{evaluation.starFeedback.result}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Stronger Example (Slide 8: Stronger example) */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowModelAnswer(!showModelAnswer)}
                className="w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span>Stronger example (Benchmark Model Answer)</span>
                </div>
                {showModelAnswer ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showModelAnswer && (
                <div className="p-5 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 animate-in fade-in duration-150">
                  <p>{evaluation.strongerExample}</p>
                </div>
              )}
            </div>

            {/* Optional Follow-up Drill Section */}
            {!currentRecord.followUpQuestion ? (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="text-xs">
                  <strong className="font-bold text-slate-900 dark:text-white block">
                    Challenge Yourself With a Follow-Up Question
                  </strong>
                  <span className="text-slate-500 dark:text-slate-400">
                    Interviewer will probe deeper into your answer's architecture or edge cases.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRequestFollowUp}
                  disabled={generatingFollowUp}
                  className="px-3.5 py-2 rounded-xl border border-purple-300 dark:border-purple-700 text-xs font-bold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950 transition-colors shrink-0 disabled:opacity-50"
                >
                  {generatingFollowUp ? 'Generating...' : 'Ask Follow-Up Probe'}
                </button>
              </div>
            ) : (
              /* Follow-up Question Active Card */
              <div className="p-5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-200 text-purple-900 dark:bg-purple-900 dark:text-purple-200">
                    Interviewer Follow-Up Drill
                  </span>
                </div>

                <p className="font-bold text-sm text-slate-900 dark:text-white">
                  "{currentRecord.followUpQuestion.questionText}"
                </p>

                {!currentRecord.followUpEvaluation ? (
                  <div className="space-y-3">
                    <textarea
                      rows={3}
                      value={followUpAnswer}
                      onChange={(e) => setFollowUpAnswer(e.target.value)}
                      placeholder="Respond to this follow-up probe..."
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleSubmitFollowUp}
                        disabled={!followUpAnswer.trim() || isSubmittingFollowUp}
                        className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors disabled:opacity-50"
                      >
                        {isSubmittingFollowUp ? 'Evaluating Follow-Up...' : 'Submit Follow-Up Response'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-purple-100 dark:border-purple-800/60 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        Follow-Up Score: {currentRecord.followUpEvaluation.overallScore}/10
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {currentRecord.followUpEvaluation.briefExplanation}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Next / Finish action button */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-8 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-md shadow-purple-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <span>{currentIndex + 1 < session.questions.length ? 'Next Question' : 'View Full Results'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
