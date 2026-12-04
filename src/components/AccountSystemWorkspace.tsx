import { useEffect, useState, FormEvent, ChangeEvent } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Copy,
  Check,
  Eye,
  EyeOff,
  RefreshCw,
  LogOut,
  Upload,
  ShieldCheck,
  AlertCircle,
  Loader2,
  UserCheck,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import { auth, FIREBASE_PROJECT_INFO, testConnection } from '../firebase';
import {
  AVATAR_PRESETS,
  getLevelProgressRatio,
  getRequiredExpForNextLevel,
  isStrongPassword,
  validateAvatarFile,
} from '../utils/accountLogic';
import {
  fetchLatestProfile,
  loginWithEmailOrUsername,
  logoutOnlineAccount,
  PlayerProfileRecord,
  refreshAndCheckVerification,
  registerOnlineAccount,
  resendVerification,
  selectPresetAvatar,
  sendResetPasswordEmail,
  updateAccountNickname,
  uploadCustomAvatarFile,
} from '../services/accountService';

type AccountScreen = 'login' | 'register' | 'forgot' | 'verification' | 'profile';

interface AccountSystemWorkspaceProps {
  onInspectScript?: (path: string) => void;
  onEnterLobby?: () => void;
}

function AvatarDisplay({
  avatarUrl,
  presetId,
  nickname,
  sizeClass = 'h-20 w-20',
}: {
  avatarUrl?: string;
  presetId?: string;
  nickname?: string;
  sizeClass?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={`${nickname || 'Player'} avatar`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-xl border border-slate-700 object-cover bg-slate-900`}
      />
    );
  }

  const preset = AVATAR_PRESETS.find((p) => p.id === presetId) ?? AVATAR_PRESETS[0];
  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-xl border border-slate-700 font-display text-xl font-bold tracking-wider select-none`}
      style={{ backgroundColor: preset.bgHex, color: preset.accentHex }}
      aria-label={`${preset.label} default avatar`}
    >
      {preset.monogram}
    </div>
  );
}

export function AccountSystemWorkspace({ onInspectScript, onEnterLobby }: AccountSystemWorkspaceProps) {
  const [screen, setScreen] = useState<AccountScreen>('login');
  const [authReady, setAuthReady] = useState(false);
  const [connectionWarning, setConnectionWarning] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PlayerProfileRecord | null>(null);

  const [isBusy, setIsBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success' | 'info'; text: string } | null>(
    null
  );
  const [showConsoleSetupHelp, setShowConsoleSetupHelp] = useState(false);

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);

  // Register form state
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Forgot password state
  const [resetEmail, setResetEmail] = useState('');

  // Profile actions state
  const [isEditingNickname, setIsEditingNickname] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState('');
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [pendingAvatarPreviewUrl, setPendingAvatarPreviewUrl] = useState<string>('');
  const [copiedPlayerId, setCopiedPlayerId] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    let active = true;
    testConnection().then((res) => {
      if (!active) return;
      if (!res.online && res.message) {
        setConnectionWarning(res.message);
      }
    });

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setCurrentUser(user);
      if (!user) {
        setProfile(null);
        setScreen((prev) => (prev === 'register' || prev === 'forgot' ? prev : 'login'));
        setAuthReady(true);
        return;
      }

      try {
        const fetched = await fetchLatestProfile(user.uid);
        if (!active) return;
        setProfile(fetched);
        if (fetched) {
          setNicknameDraft(fetched.nickname);
        }
        setScreen(user.emailVerified ? 'profile' : 'verification');
      } catch {
        setScreen(user.emailVerified ? 'profile' : 'verification');
      } finally {
        if (active) setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (pendingAvatarPreviewUrl) {
        URL.revokeObjectURL(pendingAvatarPreviewUrl);
      }
    };
  }, [pendingAvatarPreviewUrl]);

  const switchScreen = (next: AccountScreen) => {
    setFeedback(null);
    setShowConsoleSetupHelp(false);
    setShowLogoutConfirm(false);
    setScreen(next);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setShowConsoleSetupHelp(false);
    setIsBusy(true);
    setBusyLabel('Authenticating with Firebase...');

    const res = await loginWithEmailOrUsername(loginIdentifier, loginPassword, rememberSession);
    setIsBusy(false);

    if (!res.success) {
      setFeedback({ type: 'error', text: res.message });
      if (res.requiresEmailProviderSetup) setShowConsoleSetupHelp(true);
      return;
    }

    setFeedback({ type: 'success', text: res.message });
    if (res.data) {
      setProfile(res.data.profile);
      if (res.data.profile) setNicknameDraft(res.data.profile.nickname);
      setScreen(res.data.user.emailVerified ? 'profile' : 'verification');
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setShowConsoleSetupHelp(false);
    setIsBusy(true);
    setBusyLabel('Creating Firebase account & Player ID...');

    const res = await registerOnlineAccount(
      regUsername,
      regEmail,
      regPassword,
      regConfirmPassword
    );
    setIsBusy(false);

    if (!res.success) {
      setFeedback({ type: 'error', text: res.message });
      if (res.requiresEmailProviderSetup) setShowConsoleSetupHelp(true);
      return;
    }

    setFeedback({ type: 'success', text: res.message });
    if (res.data) {
      setProfile(res.data.profile);
      setScreen('verification');
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsBusy(true);
    setBusyLabel('Sending password reset email...');

    const res = await sendResetPasswordEmail(resetEmail);
    setIsBusy(false);

    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.requiresEmailProviderSetup) setShowConsoleSetupHelp(true);
  };

  const handleResendVerification = async () => {
    setFeedback(null);
    setIsBusy(true);
    setBusyLabel('Resending verification email...');
    const res = await resendVerification();
    setIsBusy(false);
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
  };

  const handleCheckVerification = async () => {
    setFeedback(null);
    setIsBusy(true);
    setBusyLabel('Checking Firebase verification token...');
    const res = await refreshAndCheckVerification();
    setIsBusy(false);

    if (res.data?.profile) {
      setProfile(res.data.profile);
      setNicknameDraft(res.data.profile.nickname);
    }

    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success && res.data?.verified) {
      setScreen('profile');
    }
  };

  const handleCopyPlayerId = async () => {
    if (!profile?.playerId) return;
    try {
      await navigator.clipboard.writeText(profile.playerId);
      setCopiedPlayerId(true);
      window.setTimeout(() => setCopiedPlayerId(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleSaveNickname = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setFeedback(null);
    setIsBusy(true);
    setBusyLabel('Updating Nickname in Firestore...');
    const res = await updateAccountNickname(profile.uid, profile.nickname, nicknameDraft);
    setIsBusy(false);

    if (!res.success) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    if (res.data) {
      setProfile(res.data);
      setNicknameDraft(res.data.nickname);
    }
    setIsEditingNickname(false);
    setFeedback({ type: 'success', text: res.message });
  };

  const handleAvatarFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const check = validateAvatarFile(file.name, file.size, file.type);
    if (!check.valid) {
      setFeedback({ type: 'error', text: check.error });
      return;
    }

    if (pendingAvatarPreviewUrl) {
      URL.revokeObjectURL(pendingAvatarPreviewUrl);
    }

    setPendingAvatarFile(file);
    setPendingAvatarPreviewUrl(URL.createObjectURL(file));
    setFeedback({ type: 'info', text: 'Preview ready. Click Save Avatar to upload to Firebase Storage.' });
  };

  const handleSaveCustomAvatar = async () => {
    if (!profile || !pendingAvatarFile) return;
    setFeedback(null);
    setIsBusy(true);
    setBusyLabel('Uploading avatar to Firebase Storage...');
    const res = await uploadCustomAvatarFile(profile.uid, pendingAvatarFile);
    setIsBusy(false);

    if (!res.success) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    if (res.data) setProfile(res.data);
    setPendingAvatarFile(null);
    if (pendingAvatarPreviewUrl) {
      URL.revokeObjectURL(pendingAvatarPreviewUrl);
      setPendingAvatarPreviewUrl('');
    }
    setIsEditingAvatar(false);
    setFeedback({ type: 'success', text: res.message });
  };

  const handleSelectPresetAvatar = async (presetId: string) => {
    if (!profile) return;
    setFeedback(null);
    setIsBusy(true);
    setBusyLabel('Updating avatar preset...');
    const res = await selectPresetAvatar(profile.uid, presetId);
    setIsBusy(false);

    if (!res.success) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    if (res.data) setProfile(res.data);
    setPendingAvatarFile(null);
    setIsEditingAvatar(false);
    setFeedback({ type: 'success', text: res.message });
  };

  const handleRefreshProfile = async () => {
    if (!currentUser) return;
    setFeedback(null);
    setIsBusy(true);
    setBusyLabel('Fetching latest profile from Firestore...');
    try {
      await currentUser.reload();
      const latest = await fetchLatestProfile(currentUser.uid);
      if (latest) {
        setProfile(latest);
        setNicknameDraft(latest.nickname);
      }
      setFeedback({ type: 'success', text: 'Profile refreshed from Cloud Firestore.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to refresh profile.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmedLogout = async () => {
    setIsBusy(true);
    setBusyLabel('Signing out & clearing local session...');
    await logoutOnlineAccount();
    setIsBusy(false);
    setShowLogoutConfirm(false);
    setProfile(null);
    setCurrentUser(null);
    setLoginPassword('');
    setFeedback({ type: 'info', text: 'Logged out safely. Local session cleared.' });
    setScreen('login');
  };

  const level = profile?.accountLevel ?? 1;
  const currentExp = profile?.accountExp ?? 0;
  const nextExp = getRequiredExpForNextLevel(level);
  const expProgressPct = Math.round(getLevelProgressRatio(level, currentExp) * 100);

  return (
    <div className="space-y-6">
      {/* Header summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Online Login & Account System (Stage 2)
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Connected to Firebase Project <span className="font-mono text-slate-800">{FIREBASE_PROJECT_INFO.projectId}</span> · HTTPS Auth, Firestore & Storage
          </p>
        </div>
      </div>

      {connectionWarning && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {connectionWarning}
        </div>
      )}

      {/* Dark Theme Android Landscape Account Frame */}
      <div className="relative overflow-hidden rounded-2xl border-4 border-slate-900 bg-slate-950 text-slate-100 shadow-sm">
        {/* Background Image Placeholder with Measured Contrast Scrim */}
        <img
          src="/src/assets/images/laplace_dark_backdrop_1796370473239.jpg"
          alt="Laplace dark architectural backdrop"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-950/75 to-slate-950/85"
        />

        {/* Safe-area content container */}
        <div className="relative z-10 min-h-[540px] p-5 sm:p-8 lg:p-10">
          {/* Top inside-game bar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div>
              <p className="text-xs font-medium text-blue-300">
                Laplace Account Service · Android Landscape Safe Area
              </p>
              <h3 className="font-display text-lg font-bold tracking-tight text-white">
                {screen === 'login' && 'Sign In to Laplace'}
                {screen === 'register' && 'Create Online Account'}
                {screen === 'forgot' && 'Reset Account Password'}
                {screen === 'verification' && 'Verify Your Email'}
                {screen === 'profile' && 'Player Profile'}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
              <button
                type="button"
                onClick={() => switchScreen('login')}
                className={`rounded-md px-2.5 py-1 whitespace-nowrap transition-colors ${
                  screen === 'login' ? 'bg-slate-800 text-white' : 'hover:text-white'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => switchScreen('register')}
                className={`rounded-md px-2.5 py-1 whitespace-nowrap transition-colors ${
                  screen === 'register' ? 'bg-slate-800 text-white' : 'hover:text-white'
                }`}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => switchScreen('forgot')}
                className={`rounded-md px-2.5 py-1 whitespace-nowrap transition-colors ${
                  screen === 'forgot' ? 'bg-slate-800 text-white' : 'hover:text-white'
                }`}
              >
                Forgot Password
              </button>
              {currentUser && (
                <>
                  <button
                    type="button"
                    onClick={() => switchScreen('verification')}
                    className={`rounded-md px-2.5 py-1 whitespace-nowrap transition-colors ${
                      screen === 'verification' ? 'bg-slate-800 text-white' : 'hover:text-white'
                    }`}
                  >
                    Verification
                  </button>
                  <button
                    type="button"
                    onClick={() => switchScreen('profile')}
                    className={`rounded-md px-2.5 py-1 whitespace-nowrap transition-colors ${
                      screen === 'profile' ? 'bg-slate-800 text-white' : 'hover:text-white'
                    }`}
                  >
                    Profile
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Loading Overlay */}
          {(!authReady || isBusy) && (
            <div
              role="status"
              className="mb-5 flex items-center gap-3 rounded-xl border border-blue-500/30 bg-blue-950/60 px-4 py-3 text-sm text-blue-100"
            >
              <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
              <span>{!authReady ? 'Restoring Firebase session...' : busyLabel}</span>
            </div>
          )}

          {/* Feedback Banner */}
          {feedback && (
            <div
              role="alert"
              className={`mb-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
                feedback.type === 'error'
                  ? 'border-red-500/40 bg-red-950/60 text-red-200'
                  : feedback.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200'
                  : 'border-slate-700 bg-slate-900/80 text-slate-200'
              }`}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-1.5">
                <p>{feedback.text}</p>
                {showConsoleSetupHelp && (
                  <p className="text-xs text-slate-300">
                    Setup action: Open Firebase Console for project{' '}
                    <span className="font-mono text-white">{FIREBASE_PROJECT_INFO.projectId}</span> →{' '}
                    <strong>Authentication → Sign-in method → Email/Password → Enable</strong>.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 1. LOGIN SCREEN */}
          {screen === 'login' && (
            <form
              onSubmit={handleLoginSubmit}
              noValidate
              className="mx-auto max-w-md space-y-4 rounded-xl border border-slate-800 bg-slate-900/90 p-6"
            >
              <div>
                <label htmlFor="login-identifier" className="block text-xs font-medium text-slate-300">
                  Email or Username
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="player@example.com"
                  autoComplete="username"
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-medium text-slate-300">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pr-10 pl-3.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-white"
                  >
                    {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300 select-none">
                  <input
                    type="checkbox"
                    checked={rememberSession}
                    onChange={(e) => setRememberSession(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-blue-600"
                  />
                  <span>Remember Session</span>
                </label>

                <button
                  type="button"
                  onClick={() => switchScreen('forgot')}
                  className="font-medium text-blue-400 hover:text-blue-300 hover:underline"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                Login
              </button>

              <p className="text-center text-xs text-slate-400">
                No account yet?{' '}
                <button
                  type="button"
                  onClick={() => switchScreen('register')}
                  className="font-semibold text-blue-400 hover:text-blue-300 hover:underline"
                >
                  Create Account
                </button>
              </p>
            </form>
          )}

          {/* 2. REGISTER SCREEN */}
          {screen === 'register' && (
            <form
              onSubmit={handleRegisterSubmit}
              noValidate
              className="mx-auto max-w-lg space-y-4 rounded-xl border border-slate-800 bg-slate-900/90 p-6"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-username" className="block text-xs font-medium text-slate-300">
                    Username
                  </label>
                  <input
                    id="reg-username"
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="laplace_player"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-medium text-slate-300">
                    Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="player@example.com"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-password" className="block text-xs font-medium text-slate-300">
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="reg-password"
                      type={showRegPassword ? 'text' : 'password'}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min. 8 chars"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pr-10 pl-3.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword((prev) => !prev)}
                      aria-label={showRegPassword ? 'Hide registration password' : 'Show registration password'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-white"
                    >
                      {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-confirm" className="block text-xs font-medium text-slate-300">
                    Confirm Password
                  </label>
                  <input
                    id="reg-confirm"
                    type={showRegPassword ? 'text' : 'password'}
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="text-xs text-slate-400">
                Password strength:{' '}
                <span className={isStrongPassword(regPassword) ? 'text-emerald-400 font-medium' : 'text-slate-300'}>
                  {isStrongPassword(regPassword)
                    ? 'Strong (8+ chars, upper, lower, digit)'
                    : 'Requires 8+ chars, uppercase, lowercase, and a number'}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => switchScreen('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Login</span>
                </button>
                <button
                  type="submit"
                  disabled={isBusy}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
                >
                  Register Account
                </button>
              </div>
            </form>
          )}

          {/* 3. FORGOT PASSWORD SCREEN */}
          {screen === 'forgot' && (
            <form
              onSubmit={handleForgotSubmit}
              noValidate
              className="mx-auto max-w-md space-y-4 rounded-xl border border-slate-800 bg-slate-900/90 p-6"
            >
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <KeyRound className="h-4 w-4 text-blue-400" />
                <span>Send a Firebase password reset link to your registered email.</span>
              </div>
              <div>
                <label htmlFor="reset-email" className="block text-xs font-medium text-slate-300">
                  Account Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="player@example.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => switchScreen('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Login</span>
                </button>
                <button
                  type="submit"
                  disabled={isBusy}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
                >
                  Send Reset Link
                </button>
              </div>
            </form>
          )}

          {/* 4. EMAIL VERIFICATION SCREEN */}
          {screen === 'verification' && (
            <div className="mx-auto max-w-lg space-y-5 rounded-xl border border-slate-800 bg-slate-900/90 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h4 className="font-display text-base font-semibold text-white">
                    Account Verification Required
                  </h4>
                  <p className="mt-1 text-sm text-slate-300">
                    Email: <span className="font-mono text-white">{currentUser?.email ?? '-'}</span>
                  </p>
                </div>
                <span
                  className={`font-mono text-xs font-semibold ${
                    currentUser?.emailVerified ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {currentUser?.emailVerified ? 'Status: Verified' : 'Status: Unverified'}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-slate-300">
                Open the verification link sent to your email inbox, then click{' '}
                <strong className="text-white">Check Verification</strong>. Editing Nickname and uploading an Avatar remain restricted until Firebase confirms verification.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleCheckVerification}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Check Verification</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleResendVerification}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                >
                  Resend Verification
                </button>

                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(true)}
                  className="ml-auto rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  Logout
                </button>
              </div>
            </div>
          )}

          {/* 5. PLAYER PROFILE SCREEN */}
          {screen === 'profile' && (
            <div className="space-y-5">
              {!profile ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-6 text-sm text-slate-300">
                  No profile document found for this UID. Register a new account to create a Firestore profile and Player ID automatically.
                </div>
              ) : (
                <div className="grid gap-5 lg:grid-cols-12">
                  {/* Left Identity & Level Panel */}
                  <div className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/90 p-5 lg:col-span-7">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <AvatarDisplay
                          avatarUrl={pendingAvatarPreviewUrl || profile.avatarUrl}
                          presetId={profile.avatarPresetId}
                          nickname={profile.nickname}
                        />
                        <div>
                          <h4 className="font-display text-xl font-bold text-white">
                            {profile.nickname}
                          </h4>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                            <span className="font-mono tabular-nums">
                              Player ID: {profile.playerId}
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyPlayerId}
                              aria-label="Copy Player ID"
                              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                            >
                              {copiedPlayerId ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-400" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">
                            {profile.email} ·{' '}
                            <span className={profile.emailVerified ? 'text-emerald-400' : 'text-amber-400'}>
                              {profile.emailVerified ? 'Verified' : 'Unverified'}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {onEnterLobby && (
                          <button
                            type="button"
                            onClick={onEnterLobby}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
                          >
                            <span>Enter 3D Lobby</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleRefreshProfile}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Refresh Profile</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowLogoutConfirm(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-900/60 bg-red-950/50 px-3 py-1.5 text-xs font-medium text-red-200 hover:bg-red-900/60"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Logout</span>
                        </button>
                      </div>
                    </div>

                    {/* Account Level & EXP Bar */}
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-display font-semibold text-white">
                          Account Level {level}
                        </span>
                        <span className="font-mono tabular-nums text-slate-300">
                          {currentExp} / {nextExp} EXP ({expProgressPct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-blue-500 transition-all duration-200"
                          style={{ width: `${expProgressPct}%` }}
                        />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 tabular-nums">
                        <span>Total EXP: {profile.totalExp} · Next Level: {nextExp} EXP</span>
                        <span>Registered: {profile.registrationDateIso ? new Date(profile.registrationDateIso).toLocaleDateString() : 'Just now'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Edit Nickname & Change Avatar Panel */}
                  <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/90 p-5 lg:col-span-5">
                    {/* Edit Nickname */}
                    <div>
                      <div className="flex items-center justify-between">
                        <h5 className="font-display text-sm font-semibold text-white">Nickname</h5>
                        <button
                          type="button"
                          onClick={() => setIsEditingNickname((v) => !v)}
                          className="text-xs font-medium text-blue-400 hover:underline"
                        >
                          {isEditingNickname ? 'Cancel' : 'Edit Nickname'}
                        </button>
                      </div>

                      {isEditingNickname ? (
                        <form onSubmit={handleSaveNickname} className="mt-2 flex gap-2">
                          <label htmlFor="edit-nickname" className="sr-only">
                            New Nickname
                          </label>
                          <input
                            id="edit-nickname"
                            type="text"
                            value={nicknameDraft}
                            onChange={(e) => setNicknameDraft(e.target.value)}
                            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={isBusy}
                            className="shrink-0 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                          >
                            Save
                          </button>
                        </form>
                      ) : (
                        <p className="mt-1 text-xs text-slate-400">
                          Current display name: <span className="text-slate-200">{profile.nickname}</span>
                        </p>
                      )}
                    </div>

                    {/* Change Avatar */}
                    <div className="border-t border-slate-800 pt-4">
                      <div className="flex items-center justify-between">
                        <h5 className="font-display text-sm font-semibold text-white">Avatar</h5>
                        <button
                          type="button"
                          onClick={() => setIsEditingAvatar((v) => !v)}
                          className="text-xs font-medium text-blue-400 hover:underline"
                        >
                          {isEditingAvatar ? 'Close' : 'Change Avatar'}
                        </button>
                      </div>

                      {isEditingAvatar ? (
                        <div className="mt-3 space-y-3">
                          <div className="grid grid-cols-4 gap-2">
                            {AVATAR_PRESETS.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => handleSelectPresetAvatar(preset.id)}
                                className={`flex flex-col items-center rounded-lg border p-2 text-[11px] transition-colors ${
                                  profile.avatarPresetId === preset.id && !profile.avatarUrl
                                    ? 'border-blue-500 bg-slate-800 text-white'
                                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-white'
                                }`}
                              >
                                <span
                                  className="mb-1 flex h-8 w-8 items-center justify-center rounded-md font-display text-xs font-bold"
                                  style={{ backgroundColor: preset.bgHex, color: preset.accentHex }}
                                >
                                  {preset.monogram}
                                </span>
                                <span>{preset.label}</span>
                              </button>
                            ))}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700">
                              <Upload className="h-3.5 w-3.5" />
                              <span>Choose Image (PNG/JPG/WEBP ≤ 2MB)</span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={handleAvatarFileSelected}
                                className="sr-only"
                              />
                            </label>

                            {pendingAvatarFile && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={handleSaveCustomAvatar}
                                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                              >
                                Save Avatar
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-slate-400">
                          Choose a built-in preset or upload an image to Firebase Storage.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Logout Confirmation Modal */}
          {showLogoutConfirm && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="logout-confirm-title"
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
            >
              <div className="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-5 text-white shadow-lg">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="h-5 w-5 text-amber-400" />
                  <h4 id="logout-confirm-title" className="font-display text-base font-semibold">
                    Confirm Logout
                  </h4>
                </div>
                <p className="mt-2 text-sm text-slate-300">
                  Signing out will clear your local session and return you to the Login screen.
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLogoutConfirm(false)}
                    className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmedLogout}
                    className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-500"
                  >
                    Confirm Logout
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Stage 2 Unity C# Script Shortcuts */}
      <div className="grid gap-4 md:grid-cols-4">
        {[
          {
            title: 'Auth & Session',
            desc: 'AuthManager, LoginManager, RegisterManager, LogoutManager, AccountVerification, SessionManager.',
            path: 'Assets/Scripts/Account/AuthManager.cs',
            label: 'AuthManager.cs',
          },
          {
            title: 'Profile & Player ID',
            desc: 'ProfileManager, PlayerData, PlayerIDManager (10-digit unique), NicknameManager, AvatarManager.',
            path: 'Assets/Scripts/Profile/ProfileManager.cs',
            label: 'ProfileManager.cs',
          },
          {
            title: 'Level & EXP',
            desc: 'Read-only client sync with server-authoritative EXP curve (100 * level^2).',
            path: 'Assets/Scripts/Level/AccountLevelManager.cs',
            label: 'AccountLevelManager.cs',
          },
          {
            title: 'Firebase Rules & Setup',
            desc: 'Firestore & Storage security rules, Cloud Functions, and Unity SDK setup guide.',
            path: 'FirebaseSetup.md',
            label: 'FirebaseSetup.md',
          },
        ].map((card) => (
          <div
            key={card.path}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
          >
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">{card.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{card.desc}</p>
            </div>
            {onInspectScript && (
              <button
                type="button"
                onClick={() => onInspectScript(card.path)}
                className="mt-3 self-start text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline"
              >
                Inspect {card.label} →
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
