import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { authController } from './auth.controller';
import { loginSchema, signupSchema } from './auth.validation';

const authRouter = Router();

authRouter.post('/signup', validate(signupSchema), authController.signup);
authRouter.post('/login', validate(loginSchema), authController.login);

export default authRouter;