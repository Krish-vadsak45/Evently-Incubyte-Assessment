import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { EnvConfig } from '../config/env.js';
import { AuthController } from '../controllers/auth.controller.js';
import { validateBody } from '../middleware/validateRequest.js';
import { MongooseUserRepository } from '../repositories/user.repository.js';
import { AuthService } from '../services/auth.service.js';
import { loginSchema, registerSchema } from '../validators/auth.validator.js';

export function createAuthRouter(env: EnvConfig): Router {
  const router = Router();
  const userRepository = new MongooseUserRepository();
  const authService = new AuthService(userRepository, env);
  const authController = new AuthController(authService);

  const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.nodeEnv === 'test',
    message: {
      success: false,
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many authentication attempts, please try again later',
      },
    },
  });

  router.post('/register', authRateLimiter, validateBody(registerSchema), authController.register);
  router.post('/login', authRateLimiter, validateBody(loginSchema), authController.login);

  return router;
}
