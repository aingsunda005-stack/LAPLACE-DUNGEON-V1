import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateCandidatePlayerId,
  getLevelProgressRatio,
  getRequiredExpForNextLevel,
  isStrongPassword,
  mapFirebaseAuthError,
  validateAvatarFile,
  validateNickname,
  validateRegistrationInput,
} from './accountLogic';

test('validateRegistrationInput enforces username, email, password strength, and confirmation', () => {
  assert.equal(
    validateRegistrationInput('ab', 'user@example.com', 'Pass1234', 'Pass1234').valid,
    false
  );
  assert.equal(
    validateRegistrationInput('laplace_01', 'invalid-email', 'Pass1234', 'Pass1234').valid,
    false
  );
  assert.equal(
    validateRegistrationInput('laplace_01', 'user@example.com', 'weakpass', 'weakpass').valid,
    false
  );
  assert.equal(
    validateRegistrationInput('laplace_01', 'user@example.com', 'Pass1234', 'Mismatch1').valid,
    false
  );
  assert.equal(
    validateRegistrationInput('laplace_01', 'user@example.com', 'Pass1234', 'Pass1234').valid,
    true
  );
});

test('isStrongPassword requires >= 8 chars, upper, lower, digit', () => {
  assert.equal(isStrongPassword('Short1A'), false);
  assert.equal(isStrongPassword('alllowercase1'), false);
  assert.equal(isStrongPassword('NoDigitsHere'), false);
  assert.equal(isStrongPassword('Laplace2026'), true);
});

test('validateNickname blocks invalid length, bad chars, and reserved words', () => {
  assert.equal(validateNickname('ab').valid, false);
  assert.equal(validateNickname('bad@nick!').valid, false);
  assert.equal(validateNickname('SystemAdmin').valid, false);
  assert.equal(validateNickname('Laplace Player').valid, true);
});

test('validateAvatarFile enforces 2MB limit and PNG/JPG/WEBP formats', () => {
  assert.equal(validateAvatarFile('avatar.gif', 1024, 'image/gif').valid, false);
  assert.equal(validateAvatarFile('avatar.png', 3 * 1024 * 1024, 'image/png').valid, false);
  assert.equal(validateAvatarFile('avatar.webp', 512000, 'image/webp').valid, true);
});

test('generateCandidatePlayerId produces 10-digit numeric ID starting at 1000000000', () => {
  const low = generateCandidatePlayerId(0);
  const mid = generateCandidatePlayerId(0.5);
  assert.match(low, /^[0-9]{10}$/);
  assert.match(mid, /^[0-9]{10}$/);
  assert.equal(low, '1000000000');
});

test('EXP curve matches Unity AccountEXPManager formula 100 * level^2', () => {
  assert.equal(getRequiredExpForNextLevel(1), 100);
  assert.equal(getRequiredExpForNextLevel(2), 400);
  assert.equal(getRequiredExpForNextLevel(5), 2500);
  assert.equal(getLevelProgressRatio(2, 200), 0.5);
});

test('mapFirebaseAuthError surfaces Email/Password console setup guidance on operation-not-allowed', () => {
  const res = mapFirebaseAuthError('Firebase: Error (auth/operation-not-allowed).');
  assert.equal(res.requiresEmailProviderSetup, true);
  assert.match(res.message, /Email\/Password/);
});
