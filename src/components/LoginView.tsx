import React, { useState } from 'react';
import {
  Sparkles,
  Lock,
  Mail,
  User,
  Briefcase,
  GraduationCap,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
  Info,
} from 'lucide-react';
import { ExperienceLevel, UserProfile } from '../types/interview';
import { ActiveTab } from './Sidebar';

interface LoginViewProps {
  currentUser: UserProfile | null;
  onLoginSuccess: (user: UserProfile) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onLoadMayaDemo?: () => void;
}

const DEMO_ACCOUNTS: (UserProfile & { description: string; badge: string; isFeatured?: boolean })[] = [
  {
    id: 'user-maya',
    name: 'Maya',
    email: 'maya@example.com',
    targetRole: 'Python Developer',
    experienceLevel: 'Fresher',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    joinedAt: '2026-10-22',
    description: 'Final-year student • 7 days to interview • 2 resume projects (Flask & Weather API)',
    badge: 'Presentation Featured Persona',
    isFeatured: true,
  },
  {
    id: 'user-alex',
    name: 'Alex Chen',
    email: 'alex.chen@example.com',
    targetRole: 'Software Developer',
    experienceLevel: 'Intermediate',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
    joinedAt: '2026-09-15',
    description: 'Mid-level engineer • System design & distributed APIs',
    badge: 'Intermediate Full-Stack',
  },
  {
    id: 'user-sarah',
    name: 'Sarah Miller',
    email: 'sarah.miller@example.com',
    targetRole: 'AI/ML Engineer',
    experienceLevel: 'Experienced',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=120&auto=format&fit=crop&q=80',
    joinedAt: '2026-08-10',
    description: 'Senior ML engineer • LLM architectures & inference pipelines',
    badge: 'Senior Tech Lead',
  },
  {
    id: 'user-priya',
    name: 'Priya Patel',
    email: 'priya.patel@example.com',
    targetRole: 'Data Analyst',
    experienceLevel: 'Fresher',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
    joinedAt: '2026-10-01',
    description: 'Junior data analyst • SQL querying & business metrics',
    badge: 'Entry Analytics',
  },
];

export const LoginView: React.FC<LoginViewProps> = ({
  currentUser,
  onLoginSuccess,
  onNavigateTab,
  onLoadMayaDemo,
}) => {
  const [isRegisterMode, setIsRegisterMode] = useState<boolean>(false);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [targetRole, setTargetRole] = useState<string>('Python Developer');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('Fresher');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (!email || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password || password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    if (isRegisterMode && !name.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    const user: UserProfile = {
      id: `user-${Date.now()}`,
      name: isRegisterMode ? name.trim() : email.split('@')[0],
      email: email.trim(),
      targetRole,
      experienceLevel,
      joinedAt: new Date().toISOString().split('T')[0],
      avatarUrl: undefined,
    };

    onLoginSuccess(user);
    onNavigateTab('dashboard');
  };

  const handleSelectDemo = (demoUser: (typeof DEMO_ACCOUNTS)[0]) => {
    if (demoUser.id === 'user-maya' && onLoadMayaDemo) {
      onLoadMayaDemo();
    } else {
      onLoginSuccess(demoUser);
    }
    onNavigateTab('dashboard');
  };

  const handleGoogleSignIn = () => {
    const googleUser: UserProfile = {
      id: 'google-user-1',
      name: 'Google Candidate',
      email: 'candidate@gmail.com',
      targetRole: 'Python Developer',
      experienceLevel: 'Fresher',
      joinedAt: new Date().toISOString().split('T')[0],
    };
    onLoginSuccess(googleUser);
    onNavigateTab('dashboard');
  };

  const handleForgotPassword = () => {
    setInfoMessage(
      'Password reset request received. In demo environment, use any 6-character password or select a 1-click candidate profile.'
    );
  };

  const handleContinueAsGuest = () => {
    const guest: UserProfile = {
      id: 'guest',
      name: 'Guest Candidate',
      email: 'guest@interviewly.app',
      targetRole: 'Software Developer',
      experienceLevel: 'Intermediate',
      joinedAt: new Date().toISOString().split('T')[0],
      isGuest: true,
    };
    onLoginSuccess(guest);
    onNavigateTab('dashboard');
  };

  return (
    <div className="max-w-xl mx-auto py-4 sm:py-8 space-y-6 animate-in fade-in duration-200">
      {/* Brand Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-slate-900 via-indigo-900 to-purple-600 text-white shadow-lg shadow-purple-600/25 mb-1">
          <Sparkles className="w-6 h-6 text-purple-200" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {currentUser
            ? 'Your Interviewly Account'
            : isRegisterMode
            ? 'Create Your Account'
            : 'Welcome back'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
          {currentUser
            ? `Signed in as ${currentUser.name} (${currentUser.email})`
            : isRegisterMode
            ? 'Set up your profile to start preparing for tech interviews.'
            : 'Sign in to continue practicing'}
        </p>
      </div>

      {/* Main Auth Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
        {/* If already logged in, show profile card with switch/sign out options */}
        {currentUser ? (
          <div className="space-y-6">
            <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-purple-600 text-white font-extrabold text-xl flex items-center justify-center shrink-0">
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
              <div className="space-y-0.5">
                <h4 className="font-bold text-base text-slate-900 dark:text-white">
                  {currentUser.name}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">{currentUser.email}</p>
                <div className="flex items-center gap-2 pt-1 text-xs">
                  <span className="font-semibold text-purple-700 dark:text-purple-300">
                    {currentUser.targetRole}
                  </span>
                  <span>•</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {currentUser.experienceLevel}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => onNavigateTab('dashboard')}
                className="flex-1 py-3 px-4 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all text-center"
              >
                Go to Dashboard
              </button>
              <button
                type="button"
                onClick={handleContinueAsGuest}
                className="py-3 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors"
              >
                Switch User / Guest
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Mode Switcher Tabs */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode(false);
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                className={`py-2 rounded-xl text-xs font-bold transition-all ${
                  !isRegisterMode
                    ? 'bg-white dark:bg-purple-600 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode(true);
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                className={`py-2 rounded-xl text-xs font-bold transition-all ${
                  isRegisterMode
                    ? 'bg-white dark:bg-purple-600 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Error or Info banner */}
            {errorMessage && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {infoMessage && (
              <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 text-blue-800 dark:text-blue-200 text-xs flex items-center gap-2">
                <Info className="w-4 h-4 text-blue-600 shrink-0" />
                <span>{infoMessage}</span>
              </div>
            )}

            {/* Credentials Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegisterMode && (
                <div className="space-y-1">
                  <label htmlFor="reg-name" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      id="reg-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Maya Sharma"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label htmlFor="auth-email" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="maya@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  {!isRegisterMode && (
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 absolute right-3 top-2.5"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isRegisterMode && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <label htmlFor="auth-role" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Target Role
                    </label>
                    <select
                      id="auth-role"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="Python Developer">Python Developer</option>
                      <option value="Software Developer">Software Developer</option>
                      <option value="Java Developer">Java Developer</option>
                      <option value="AI/ML Engineer">AI/ML Engineer</option>
                      <option value="Data Analyst">Data Analyst</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="auth-level" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Experience Level
                    </label>
                    <select
                      id="auth-level"
                      value={experienceLevel}
                      onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="Fresher">Fresher (0-1 yrs)</option>
                      <option value="Intermediate">Intermediate (2-4 yrs)</option>
                      <option value="Experienced">Experienced (5+ yrs)</option>
                    </select>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-purple-600/25 transition-all hover:scale-[1.01] active:scale-[0.99] mt-2"
              >
                {isRegisterMode ? 'Create Free Account' : 'Sign in'}
              </button>
            </form>

            {/* Continue with Google */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full py-2.5 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-2.5 transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>

            {/* Divider */}
            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
              <span className="bg-white dark:bg-slate-900 px-3 text-[11px] font-bold uppercase text-slate-400 shrink-0">
                Or Try Demo Mode
              </span>
            </div>

            {/* Instant Demo Candidate Personas */}
            <div className="space-y-2.5">
              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                Select a candidate persona to explore the app with realistic interview histories:
              </p>

              {/* Featured Maya Persona Card */}
              {DEMO_ACCOUNTS.filter((acc) => acc.isFeatured).map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleSelectDemo(acc)}
                  className="w-full p-4 rounded-2xl border-2 border-purple-500/80 bg-gradient-to-r from-purple-50/70 via-indigo-50/50 to-white dark:from-purple-950/40 dark:via-indigo-950/30 dark:to-slate-900 text-left transition-all hover:scale-[1.01] active:scale-[0.99] shadow-sm group flex items-start gap-3.5"
                >
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-extrabold text-base flex items-center justify-center shrink-0 shadow-md">
                    M
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-300">
                        {acc.name} • Final-Year Student
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-600 text-white shadow-xs">
                        Featured
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
                      {acc.description}
                    </p>
                    <div className="flex items-center gap-2 pt-0.5 text-[11px] text-purple-700 dark:text-purple-300 font-semibold">
                      <span>Target: {acc.targetRole} ({acc.experienceLevel})</span>
                      <span>•</span>
                      <span>Click to Test Maya's Prep Week</span>
                    </div>
                  </div>
                </button>
              ))}

              {/* Other demo personas */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                {DEMO_ACCOUNTS.filter((acc) => !acc.isFeatured).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => handleSelectDemo(acc)}
                    className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-purple-400 dark:hover:border-purple-600 bg-slate-50/50 dark:bg-slate-800/40 text-left transition-all group"
                  >
                    <div className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400">
                      {acc.name}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {acc.targetRole}
                    </div>
                    <span className="inline-block mt-1 text-[9px] font-semibold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                      {acc.experienceLevel}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom Account Switch Link */}
            <div className="text-center pt-2 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode(!isRegisterMode);
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline block mx-auto"
              >
                {isRegisterMode ? 'Already have an account? Sign in' : 'New here? Create an account'}
              </button>

              <button
                type="button"
                onClick={handleContinueAsGuest}
                className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 underline"
              >
                Continue without an account as Guest
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
