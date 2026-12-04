import { useState } from 'react';
import { Lock, Mail, User, UserCheck, X } from 'lucide-react';

export type UserRole = 'Job Seeker / Migrant' | 'International Study Applicant' | 'Student / Skill Learner';

interface UserProfile {
  name: string;
  email: string;
  role: UserRole;
}

export function AuthModal({
  isOpen,
  onClose,
  onLoginSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (profile: UserProfile) => void;
}) {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [role, setRole] = useState<UserRole>('Student / Skill Learner');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const profile: UserProfile = {
      name: name.trim() || (email ? email.split('@')[0] : 'Guest User'),
      email: email.trim() || 'user@shadowshield.org',
      role,
    };
    localStorage.setItem('shadowshield_user', JSON.stringify(profile));
    onLoginSuccess(profile);
    onClose();
  };

  const handleGuestMode = () => {
    const profile: UserProfile = {
      name: 'Demo Evaluator',
      email: 'evaluator@shadowshield.org',
      role: 'Student / Skill Learner',
    };
    localStorage.setItem('shadowshield_user', JSON.stringify(profile));
    onLoginSuccess(profile);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="ss-card relative w-full max-w-md p-6 sm:p-8 space-y-6 bg-white shadow-xl rounded-[28px] animate-in fade-in zoom-in duration-200">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)]"
        >
          <X className="h-5 w-5" strokeWidth={2} />
        </button>

        <div className="space-y-1 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF9DB] text-[var(--ink)] border border-[var(--moderate)]">
            <UserCheck className="h-6 w-6" strokeWidth={2} />
          </div>
          <h2 className="text-[24px] font-extrabold text-[var(--ink)]">
            {mode === 'login' ? 'Welcome Back to ShadowShield' : mode === 'signup' ? 'Create Your Account' : 'Reset Password'}
          </h2>
          <p className="text-[14px] text-[var(--muted)]">
            {mode === 'login' ? 'Sign in to access saved roadmaps and role preferences.' : mode === 'signup' ? 'Set up your profile to personalize verified pathways.' : 'Enter your email to receive recovery instructions.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div className="space-y-1.5">
              <label className="text-[13px] font-bold text-[var(--ink)]">Full Name</label>
              <div className="relative flex items-center">
                <User className="absolute left-3.5 h-5 w-5 text-[var(--muted)]" strokeWidth={1.75} />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Maria Shafqat"
                  className="w-full rounded-[14px] border border-[var(--line)] bg-[var(--surface)] py-3 pl-11 pr-4 text-[15px] font-medium text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[13px] font-bold text-[var(--ink)]">Email Address</label>
            <div className="relative flex items-center">
              <Mail className="absolute left-3.5 h-5 w-5 text-[var(--muted)]" strokeWidth={1.75} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-[14px] border border-[var(--line)] bg-[var(--surface)] py-3 pl-11 pr-4 text-[15px] font-medium text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div className="space-y-1.5">
              <label className="text-[13px] font-bold text-[var(--ink)]">Password</label>
              <div className="relative flex items-center">
                <Lock className="absolute left-3.5 h-5 w-5 text-[var(--muted)]" strokeWidth={1.75} />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-[14px] border border-[var(--line)] bg-[var(--surface)] py-3 pl-11 pr-4 text-[15px] font-medium text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                />
              </div>
            </div>
          )}

          {(mode === 'signup' || mode === 'login') && (
            <div className="space-y-1.5">
              <label className="text-[13px] font-bold text-[var(--ink)]">Primary User Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full rounded-[14px] border border-[var(--line)] bg-[var(--surface)] py-3 px-3.5 text-[15px] font-medium text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
              >
                <option value="Student / Skill Learner">Student / Skill Learner</option>
                <option value="International Study Applicant">International Study Applicant</option>
                <option value="Job Seeker / Migrant">Job Seeker / Migrant</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            className="ss-btn-primary w-full py-3.5 text-[16px] font-bold mt-2"
          >
            {mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Recovery Link'}
          </button>
        </form>

        <div className="space-y-3 pt-2 text-center border-t border-[var(--line)]">
          <button
            type="button"
            onClick={handleGuestMode}
            className="w-full py-3 rounded-[14px] border border-[var(--ink)] bg-[var(--surface)] text-[15px] font-bold text-[var(--ink)] hover:bg-[var(--highlight)] transition-colors"
          >
            Continue as Guest (Demo Mode)
          </button>

          <div className="flex items-center justify-between text-[14px] font-medium pt-1">
            {mode === 'login' ? (
              <>
                <button
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  Forgot password?
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className="font-bold text-[var(--ink)] hover:underline"
                >
                  Create account
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setMode('login')}
                className="mx-auto font-bold text-[var(--ink)] hover:underline"
              >
                Already have an account? Sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
