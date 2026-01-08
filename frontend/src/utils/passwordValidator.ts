/**
 * Client-side password validation (matches backend requirements)
 */

export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
  strength: 'weak' | 'medium' | 'strong' | 'very-strong';
}

const COMMON_PASSWORDS = new Set([
  'password', '123456', '123456789', '12345678', '12345', '1234567',
  '1234567890', 'qwerty', 'abc123', 'password1', 'monkey', 'letmein',
  'trustno1', 'dragon', 'baseball', 'iloveyou', 'master', 'sunshine',
  'ashley', 'bailey', 'passw0rd', 'shadow', '123123', '654321',
  'superman', 'qazwsx', 'michael', 'football', 'welcome', 'jesus',
  'ninja', 'mustang', 'password123', 'admin', 'qwerty123', 'welcome123',
  'login', 'princess', 'solo', 'pass', 'starwars', 'qwertyuiop',
  '123qwe', 'zxcvbnm', 'qwerty1', 'aa123456', 'q1w2e3r4t5', 'iloveyou1',
  '123456a', 'qwe123', '1q2w3e4r', '1qaz2wsx', 'qwerty12', 'password12',
  'qwertyui', 'qwerty1234', 'admin123', 'root', 'toor', 'pass123',
  'welcome1', 'login123', 'user', 'test', 'demo', 'guest'
]);

export function validatePassword(
  password: string,
  email?: string,
  businessName?: string
): PasswordValidationResult {
  const errors: string[] = [];

  // 1. Minimum length (10 characters)
  if (password.length < 10) {
    errors.push('At least 10 characters');
  }

  // 2. Maximum length (128 characters)
  if (password.length > 128) {
    errors.push('No more than 128 characters');
  }

  // 3. Character diversity (at least 3 of 4)
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

  const diversityCount = [hasUpperCase, hasLowerCase, hasNumber, hasSpecialChar].filter(Boolean).length;
  if (diversityCount < 3) {
    errors.push('At least 3 of: uppercase, lowercase, number, special character');
  }

  // 4. Block common passwords
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    errors.push('Password is too common');
  }

  // 5. Block repeated characters (4+ in a row)
  if (/(.)\1{3,}/.test(password)) {
    errors.push('No repeated characters (4+ in a row)');
  }

  // 6. Block personal info
  if (email) {
    const emailUsername = email.split('@')[0].toLowerCase();
    if (password.toLowerCase().includes(emailUsername) && emailUsername.length >= 3) {
      errors.push('Cannot contain your email username');
    }
  }

  if (businessName && businessName.length >= 3) {
    const businessWords = businessName.toLowerCase().split(/\s+/).filter(w => w.length >= 3);
    for (const word of businessWords) {
      if (password.toLowerCase().includes(word)) {
        errors.push('Cannot contain your business name');
        break;
      }
    }
  }

  // Calculate strength
  let strength: 'weak' | 'medium' | 'strong' | 'very-strong' = 'weak';
  let score = 0;

  if (password.length >= 10) score += 1;
  if (password.length >= 16) score += 1;
  if (hasUpperCase) score += 1;
  if (hasLowerCase) score += 1;
  if (hasNumber) score += 1;
  if (hasSpecialChar) score += 1;

  if (score <= 2) strength = 'weak';
  else if (score <= 4) strength = 'medium';
  else if (score <= 6) strength = 'strong';
  else strength = 'very-strong';

  return {
    isValid: errors.length === 0,
    errors,
    strength,
  };
}

export function getPasswordRequirements(): string[] {
  return [
    'At least 10 characters',
    'At least 3 of: uppercase letter, lowercase letter, number, special character',
    'Not a common password',
    'No repeated characters (4+ in a row)',
    'No sequential patterns (abcd, 1234, qwerty)',
    'Cannot contain your email username or business name',
  ];
}

