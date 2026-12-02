import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { authService, type AuthService } from './auth.service';
import type { LoginInput, SignupInput } from './auth.validation';

export class AuthController {
  constructor(private readonly service: AuthService = authService) {}

  signup = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = req.body as SignupInput;
      const user = await this.service.signup(payload);
      sendSuccess(res, 201, 'User registered successfully', user);
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = req.body as LoginInput;
      const result = await this.service.login(payload);
      sendSuccess(res, 200, 'Login successful', result);
    } catch (error) {
      next(error);
    }
  };
}

export const authController = new AuthController();