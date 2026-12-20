import type { Request, Response } from 'express';
import { getCurrentUser, loginUser, registerUser } from '../services/auth.service.js';
import { UnauthorizedError } from '../utils/errors.js';
import type { LoginInput, RegisterInput } from '../validators/auth.validator.js';

export async function register(req: Request, res: Response): Promise<void> {
  const result = await registerUser(req.body as RegisterInput);
  res.status(201).json({
    success: true,
    data: result
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const result = await loginUser(req.body as LoginInput);
  res.status(200).json({
    success: true,
    data: result
  });
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  const user = await getCurrentUser(req.user.userId);
  res.status(200).json({
    success: true,
    data: { user }
  });
}
