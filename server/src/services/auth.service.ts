import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, toUserDTO, type UserDTO } from '../models/User.js';
import type { AuthUserPayload } from '../types/express.d.ts';
import { ConflictError, UnauthorizedError } from '../utils/errors.js';
import type { LoginInput, RegisterInput } from '../validators/auth.validator.js';

const BCRYPT_SALT_ROUNDS = 12;
// Dummy bcrypt hash used to keep response timing consistent when an email does not exist
const DUMMY_PASSWORD_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO7u4sV7s8eH8g7sQ3w4e5r6t7y8u9i0O';

export interface AuthResult {
  token: string;
  user: UserDTO;
}

function signAccessToken(payload: AuthUserPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn']
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyAccessToken(token: string): AuthUserPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.userId !== 'string' ||
      typeof decoded.email !== 'string'
    ) {
      throw new UnauthorizedError('Invalid authentication token');
    }
    return {
      userId: decoded.userId,
      email: decoded.email
    };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new UnauthorizedError('Invalid or expired authentication token');
  }
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const existing = await User.findOne({ email: input.email }).lean();
  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  try {
    const user = await User.create({
      name: input.name,
      email: input.email,
      passwordHash
    });

    const token = signAccessToken({
      userId: user._id.toString(),
      email: user.email
    });

    return {
      token,
      user: toUserDTO(user)
    };
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: number }).code === 11000
    ) {
      throw new ConflictError('An account with this email already exists');
    }
    throw error;
  }
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');

  if (!user) {
    await bcrypt.compare(input.password, DUMMY_PASSWORD_HASH);
    throw new UnauthorizedError('Invalid email or password');
  }

  const isPasswordValid = await user.comparePassword(input.password);
  if (!isPasswordValid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const token = signAccessToken({
    userId: user._id.toString(),
    email: user.email
  });

  return {
    token,
    user: toUserDTO(user)
  };
}

export async function getCurrentUser(userId: string): Promise<UserDTO> {
  const user = await User.findById(userId);
  if (!user) {
    throw new UnauthorizedError('User account no longer exists');
  }
  return toUserDTO(user);
}
