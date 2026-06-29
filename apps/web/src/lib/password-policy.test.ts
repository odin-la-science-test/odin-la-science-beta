import { PASSWORD_MIN_LENGTH, PASSWORD_RULES, passwordField } from './password-policy';

const VALID = 'Abcdefghij1!'; // 12 chars, upper, digit, special

describe('password-policy SSOT', () => {
  it('passwordField accepts a policy-compliant password', () => {
    expect(passwordField.safeParse(VALID).success).toBe(true);
  });

  it.each([
    ['too short', 'Ab1!'],
    ['no uppercase', 'abcdefghij1!'],
    ['no digit', 'Abcdefghijk!'],
    ['no special', 'Abcdefghij12'],
  ])('passwordField rejects: %s', (_label, pw) => {
    expect(passwordField.safeParse(pw).success).toBe(false);
  });

  it('PASSWORD_RULES (live checklist) agrees with passwordField on a valid password', () => {
    expect(PASSWORD_RULES.every((rule) => rule.test(VALID))).toBe(true);
  });

  it('the length rule matches PASSWORD_MIN_LENGTH', () => {
    expect(PASSWORD_RULES[0].test('a'.repeat(PASSWORD_MIN_LENGTH))).toBe(true);
    expect(PASSWORD_RULES[0].test('a'.repeat(PASSWORD_MIN_LENGTH - 1))).toBe(false);
  });
});
