export interface ValidationResult {
  valid: boolean;
  error: string;
}

export interface AvatarPreset {
  id: string;
  label: string;
  bgHex: string;
  accentHex: string;
  monogram: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'preset_sentinel',
    label: 'Sentinel',
    bgHex: '#1e3a8a',
    accentHex: '#60a5fa',
    monogram: 'SN',
  },
  {
    id: 'preset_vanguard',
    label: 'Vanguard',
    bgHex: '#0f766e',
    accentHex: '#5eead4',
    monogram: 'VG',
  },
  {
    id: 'preset_architect',
    label: 'Architect',
    bgHex: '#334155',
    accentHex: '#cbd5e1',
    monogram: 'AR',
  },
  {
    id: 'preset_horizon',
    label: 'Horizon',
    bgHex: '#7c2d12',
    accentHex: '#fdba74',
    monogram: 'HZ',
  },
];

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_AVATAR_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const USERNAME_REGEX = /^[a-zA-Z0-9_.]{3,20}$/;
const NICKNAME_REGEX = /^[a-zA-Z0-9_\- ]{3,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BLOCKED_NICKNAME_TERMS = ['admin', 'moderator', 'system', 'gm_', 'support'];

export function validateUsername(username: string): ValidationResult {
  const trimmed = username.trim();
  if (!USERNAME_REGEX.test(trimmed)) {
    return {
      valid: false,
      error: 'Username must be 3–20 characters (letters, numbers, dots, or underscores).',
    };
  }
  return { valid: true, error: '' };
}

export function validateEmail(email: string): ValidationResult {
  const trimmed = email.trim();
  if (!EMAIL_REGEX.test(trimmed) || trimmed.length > 254) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  return { valid: true, error: '' };
}

export function isStrongPassword(password: string): boolean {
  if (password.length < 8) return false;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  return hasUpper && hasLower && hasDigit;
}

export function validateRegistrationInput(
  username: string,
  email: string,
  password: string,
  confirmPassword: string
): ValidationResult {
  const uCheck = validateUsername(username);
  if (!uCheck.valid) return uCheck;

  const eCheck = validateEmail(email);
  if (!eCheck.valid) return eCheck;

  if (!isStrongPassword(password)) {
    return {
      valid: false,
      error: 'Password must be at least 8 characters with uppercase, lowercase, and a digit.',
    };
  }

  if (password !== confirmPassword) {
    return { valid: false, error: 'Password confirmation does not match.' };
  }

  return { valid: true, error: '' };
}

export function validateNickname(nickname: string): ValidationResult {
  const trimmed = nickname.trim();
  if (trimmed.length < 3 || trimmed.length > 20) {
    return { valid: false, error: 'Nickname must be between 3 and 20 characters.' };
  }
  if (!NICKNAME_REGEX.test(trimmed)) {
    return {
      valid: false,
      error: "Nickname may only contain letters, numbers, spaces, '-' or '_'.",
    };
  }
  const lower = trimmed.toLowerCase();
  if (BLOCKED_NICKNAME_TERMS.some((term) => lower.includes(term))) {
    return { valid: false, error: 'Nickname contains a reserved or restricted word.' };
  }
  return { valid: true, error: '' };
}

export function validateAvatarFile(
  fileName: string,
  sizeBytes: number,
  mimeType: string
): ValidationResult {
  if (sizeBytes <= 0) {
    return { valid: false, error: 'Selected image file is empty.' };
  }
  if (sizeBytes > MAX_AVATAR_BYTES) {
    return { valid: false, error: 'Avatar image must not exceed 2 MB.' };
  }
  const lowerExt = fileName.split('.').pop()?.toLowerCase() ?? '';
  const validExt = ['png', 'jpg', 'jpeg', 'webp'].includes(lowerExt);
  if (!ALLOWED_AVATAR_MIME_TYPES.has(mimeType) || !validExt) {
    return { valid: false, error: 'Avatar format must be PNG, JPG, or WEBP.' };
  }
  return { valid: true, error: '' };
}

export function generateCandidatePlayerId(randomValue: number = Math.random()): string {
  const safeRand = Math.min(0.999999999, Math.max(0, randomValue));
  const suffix = Math.floor(safeRand * 900000000);
  return String(1000000000 + suffix);
}

export function getRequiredExpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 100 * safeLevel * safeLevel;
}

export function getLevelProgressRatio(level: number, currentExp: number): number {
  const required = getRequiredExpForNextLevel(level);
  if (required <= 0) return 0;
  return Math.min(1, Math.max(0, currentExp / required));
}

export function mapFirebaseAuthError(codeOrMessage: string): {
  message: string;
  requiresEmailProviderSetup: boolean;
} {
  const normalized = codeOrMessage.toLowerCase();

  if (normalized.includes('operation-not-allowed')) {
    return {
      message:
        'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method -> Email/Password).',
      requiresEmailProviderSetup: true,
    };
  }
  if (normalized.includes('email-already-in-use')) {
    return {
      message: 'This email address is already registered. Please sign in instead.',
      requiresEmailProviderSetup: false,
    };
  }
  if (normalized.includes('wrong-password') || normalized.includes('invalid-credential')) {
    return {
      message: 'Invalid email or password. Please check your credentials.',
      requiresEmailProviderSetup: false,
    };
  }
  if (normalized.includes('user-not-found')) {
    return {
      message: 'No account found with that email address.',
      requiresEmailProviderSetup: false,
    };
  }
  if (normalized.includes('too-many-requests')) {
    return {
      message: 'Too many failed attempts. Please wait a moment and try again.',
      requiresEmailProviderSetup: false,
    };
  }
  if (normalized.includes('network-request-failed')) {
    return {
      message: 'Network error while reaching Firebase. Check your connection.',
      requiresEmailProviderSetup: false,
    };
  }
  return {
    message: codeOrMessage || 'Authentication request failed.',
    requiresEmailProviderSetup: false,
  };
}
