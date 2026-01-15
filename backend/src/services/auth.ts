import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db/connection.js';
import { PasswordValidator } from '../utils/passwordValidator.js';

const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';
const JWT_EXPIRES_IN = '7d';
const MAGIC_LINK_EXPIRES_HOURS = 24;
const PASSWORD_RESET_EXPIRES_HOURS = 1; // 1 hour for password reset

export interface User {
  id: string;
  business_id: string | null;
  email: string;
  role: 'host' | 'admin';
}

export interface AuthResult {
  user: User;
  token: string;
}

export class AuthService {
  async signup(email: string, password: string, businessName: string, ownerEmail?: string, role: 'host' | 'admin' = 'host'): Promise<AuthResult> {
    // Validate password
    const validation = PasswordValidator.validate(password, email, undefined, undefined, businessName);
    if (!validation.isValid) {
      throw new Error(validation.errors.join('. '));
    }

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Check if user already exists
      const existingUser = await client.query(
        'SELECT id FROM users WHERE email = $1',
        [email.toLowerCase()]
      );
      
      if (existingUser.rows.length > 0) {
        throw new Error('An account with this email already exists');
      }
      
      // Check if business name already exists
      const existingBusiness = await client.query(
        'SELECT id FROM businesses WHERE name = $1',
        [businessName.trim()]
      );
      
      if (existingBusiness.rows.length > 0) {
        throw new Error('A business with this name already exists');
      }
      
      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);
      
      // Create business
      const businessResult = await client.query(
        `INSERT INTO businesses (name, owner_email) 
         VALUES ($1, $2) 
         RETURNING id`,
        [businessName.trim(), ownerEmail || email]
      );
      const businessId = businessResult.rows[0].id;
      
      // Create user
      const userResult = await client.query(
        `INSERT INTO users (email, password_hash, business_id, role) 
         VALUES ($1, $2, $3, $4) 
         RETURNING id, email, business_id, role`,
        [email.toLowerCase(), passwordHash, businessId, role]
      );
      
      const user = userResult.rows[0];
      
      await client.query('COMMIT');
      
      // Generate JWT token
      const token = this.generateToken(user);
      
      return {
        user: {
          id: user.id,
          business_id: user.business_id,
          email: user.email,
          role: user.role,
        },
        token,
      };
    } catch (error: any) {
      await client.query('ROLLBACK');
      
      // Handle database constraint violations
      if (error.code === '23505') { // PostgreSQL unique violation
        if (error.constraint === 'users_email_key' || error.constraint === 'users_email_unique' || error.message.includes('email')) {
          throw new Error('An account with this email already exists');
        }
        if (error.constraint === 'businesses_name_unique' || error.message.includes('businesses.name') || error.message.includes('business name')) {
          throw new Error('A business with this name already exists');
        }
        // Generic unique violation
        throw new Error('A record with this information already exists');
      }
      
      // Handle connection errors
      if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        throw new Error('Database connection failed. Please check your database configuration.');
      }
      
      // Re-throw other errors as-is
      throw error;
    } finally {
      client.release();
    }
  }
  
  async login(email: string, password: string): Promise<AuthResult> {
    const client = await pool.connect();
    
    try {
      const result = await client.query(
        'SELECT id, email, password_hash, business_id, role FROM users WHERE email = $1',
        [email.toLowerCase()]
      );
      
      if (result.rows.length === 0) {
        throw new Error('Invalid credentials');
      }
      
      const user = result.rows[0];
      const isValid = await bcrypt.compare(password, user.password_hash);
      
      if (!isValid) {
        throw new Error('Invalid credentials');
      }
      
      const token = this.generateToken(user);
      
      return {
        user: {
          id: user.id,
          business_id: user.business_id,
          email: user.email,
          role: user.role,
        },
        token,
      };
    } finally {
      client.release();
    }
  }
  
  async generateMagicLink(email: string): Promise<string> {
    const token = uuidv4();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + MAGIC_LINK_EXPIRES_HOURS);
    
    const result = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    
    if (result.rows.length === 0) {
      throw new Error('User not found');
    }
    
    await pool.query(
      `UPDATE users 
       SET magic_link_token = $1, magic_link_expires_at = $2 
       WHERE email = $3`,
      [token, expiresAt, email.toLowerCase()]
    );
    
    // In production, send email with magic link
    // For now, return the token (should be sent via email)
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    return `${baseUrl}/auth/magic-link?token=${token}`;
  }
  
  async verifyMagicLink(token: string): Promise<AuthResult> {
    const result = await pool.query(
      `SELECT id, email, business_id, role, magic_link_expires_at 
       FROM users 
       WHERE magic_link_token = $1`,
      [token]
    );
    
    if (result.rows.length === 0) {
      throw new Error('Invalid magic link');
    }
    
    const user = result.rows[0];
    
    if (new Date() > new Date(user.magic_link_expires_at)) {
      throw new Error('Magic link expired');
    }
    
    // Clear magic link token
    await pool.query(
      'UPDATE users SET magic_link_token = NULL, magic_link_expires_at = NULL WHERE id = $1',
      [user.id]
    );
    
    const jwtToken = this.generateToken(user);
    
    return {
      user: {
        id: user.id,
        business_id: user.business_id,
        email: user.email,
        role: user.role,
      },
      token: jwtToken,
    };
  }
  
  async verifyToken(token: string): Promise<User> {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      
      const result = await pool.query(
        'SELECT id, email, business_id, role FROM users WHERE id = $1',
        [decoded.userId]
      );
      
      if (result.rows.length === 0) {
        throw new Error('User not found');
      }
      
      return result.rows[0];
    } catch (error) {
      throw new Error('Invalid token');
    }
  }
  
  async requestPasswordReset(email: string): Promise<string> {
    const token = uuidv4();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + PASSWORD_RESET_EXPIRES_HOURS);
    
    const result = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    
    if (result.rows.length === 0) {
      // Don't reveal if user exists for security
      // Still return success message
      return '';
    }
    
    await pool.query(
      `UPDATE users 
       SET magic_link_token = $1, magic_link_expires_at = $2 
       WHERE email = $3`,
      [token, expiresAt, email.toLowerCase()]
    );
    
    // In production, send email with reset link
    // For now, return the token (should be sent via email)
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    return `${baseUrl}/reset-password?token=${token}`;
  }
  
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const result = await pool.query(
      `SELECT id, magic_link_expires_at 
       FROM users 
       WHERE magic_link_token = $1`,
      [token]
    );
    
    if (result.rows.length === 0) {
      throw new Error('Invalid or expired reset token');
    }
    
    const user = result.rows[0];
    
    if (new Date() > new Date(user.magic_link_expires_at)) {
      throw new Error('Reset token has expired');
    }
    
    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, 10);
    
    // Update password and clear reset token
    await pool.query(
      `UPDATE users 
       SET password_hash = $1, magic_link_token = NULL, magic_link_expires_at = NULL 
       WHERE id = $2`,
      [passwordHash, user.id]
    );
  }

  private generateToken(user: any): string {
    return jwt.sign(
      {
        userId: user.id,
        email: user.email,
        businessId: user.business_id,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
  }
}

export default new AuthService();

