export const PASSWORD_MIN_LENGTH = 10;

const COMMON_PASSWORDS = new Set([
  "1234567890",
  "qwerty1234",
  "password123",
  "contraseña",
  "contrasena",
  "bienvenido",
  "iloveyou",
  "admin12345",
  "abc1234567",
  "letmein123",
]);

export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `Usa al menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  if (COMMON_PASSWORDS.has(password.trim().toLowerCase())) return "Elige una contraseña menos común.";
  if (/^(.)\1+$/.test(password) || /^(012345|123456|654321)/.test(password)) {
    return "Elige una contraseña menos predecible.";
  }
  return null;
}

export function passwordStrength(password: string): number {
  let score = 0;
  if (password.length >= PASSWORD_MIN_LENGTH) score++;
  if (password.length >= 14) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return Math.min(score, 4);
}
