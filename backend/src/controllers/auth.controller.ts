import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service.js';
import { LoginInput, RegisterInput } from '../validators/auth.validator.js';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as RegisterInput;
    const result = await this.authService.register(input);

    res.status(201).json({
      success: true,
      data: result,
    });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as LoginInput;
    const result = await this.authService.login(input);

    res.status(200).json({
      success: true,
      data: result,
    });
  };
}
