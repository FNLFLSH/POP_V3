/**
 * Industry-standard password validation
 * Requirements:
 * - Minimum 10 characters (max 128)
 * - At least 3 of 4: uppercase, lowercase, number, special char
 * - Block common passwords
 * - Block personal info (email, name, business name)
 * - Block repeated patterns
 */

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// Common compromised passwords (top 100 most common)
const COMMON_PASSWORDS = new Set([
  'password', '123456', '123456789', '12345678', '12345', '1234567',
  '1234567890', 'qwerty', 'abc123', 'password1', 'monkey', '123456789',
  'letmein', 'trustno1', 'dragon', 'baseball', 'iloveyou', 'master',
  'sunshine', 'ashley', 'bailey', 'passw0rd', 'shadow', '123123',
  '654321', 'superman', 'qazwsx', 'michael', 'football', 'welcome',
  'jesus', 'ninja', 'mustang', 'password123', 'admin', '12345678910',
  'qwerty123', 'welcome123', 'login', 'princess', 'solo', 'pass',
  'starwars', 'qwertyuiop', '123qwe', 'zxcvbnm', 'qwerty1', 'aa123456',
  'q1w2e3r4t5', 'iloveyou1', '123456a', 'qwe123', '1q2w3e4r', '1qaz2wsx',
  'qwerty12', 'password12', 'qwertyui', 'qwerty1234', 'qwertyuiop123',
  'qwertyuiopasdfghjkl', 'qwertyuiopasdfghjklzxcvbnm', 'password1234',
  'password12345', 'password123456', 'password1234567', 'password12345678',
  'password123456789', 'password1234567890', 'admin123', 'admin1234',
  'admin12345', 'root', 'toor', 'pass123', 'pass1234', 'pass12345',
  'welcome1', 'welcome12', 'welcome123', 'welcome1234', 'welcome12345',
  'login123', 'login1234', 'login12345', 'user', 'user123', 'user1234',
  'test', 'test123', 'test1234', 'demo', 'demo123', 'demo1234',
  'guest', 'guest123', 'guest1234', '1234', '12345', '123456',
  '1234567', '12345678', '123456789', '1234567890', 'qwerty', 'abc123',
  'password', 'password1', 'password12', 'password123', 'password1234'
]);

export class PasswordValidator {
  /**
   * Validate password against industry-standard requirements
   */
  static validate(
    password: string,
    email?: string,
    firstName?: string,
    lastName?: string,
    businessName?: string
  ): ValidationResult {
    const errors: string[] = [];

    // 1. Minimum length (10 characters)
    if (password.length < 10) {
      errors.push('Password must be at least 10 characters long');
    }

    // 2. Maximum length (128 characters)
    if (password.length > 128) {
      errors.push('Password must be no more than 128 characters long');
    }

    // 3. Character diversity (at least 3 of 4)
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

    const diversityCount = [hasUpperCase, hasLowerCase, hasNumber, hasSpecialChar].filter(Boolean).length;
    if (diversityCount < 3) {
      errors.push('Password must contain at least 3 of the following: uppercase letter, lowercase letter, number, special character');
    }

    // 4. Block common passwords
    if (COMMON_PASSWORDS.has(password.toLowerCase())) {
      errors.push('Password is too common. Please choose a more unique password');
    }

    // 5. Block repeated characters (4+ in a row)
    if (/(.)\1{3,}/.test(password)) {
      errors.push('Password cannot contain the same character repeated 4 or more times');
    }

    // 6. Block personal info
    if (email) {
      const emailUsername = email.split('@')[0].toLowerCase();
      if (password.toLowerCase().includes(emailUsername) && emailUsername.length >= 3) {
        errors.push('Password cannot contain your email username');
      }
    }

    if (firstName && firstName.length >= 3) {
      if (password.toLowerCase().includes(firstName.toLowerCase())) {
        errors.push('Password cannot contain your first name');
      }
    }

    if (lastName && lastName.length >= 3) {
      if (password.toLowerCase().includes(lastName.toLowerCase())) {
        errors.push('Password cannot contain your last name');
      }
    }

    if (businessName && businessName.length >= 3) {
      const businessLower = businessName.toLowerCase();
      // Check for common business-related words
      const businessWords = businessLower.split(/\s+/).filter(w => w.length >= 3);
      for (const word of businessWords) {
        if (password.toLowerCase().includes(word)) {
          errors.push('Password cannot contain your business name');
          break;
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

