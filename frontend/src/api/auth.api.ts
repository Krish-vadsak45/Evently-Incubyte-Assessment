import { AuthResult, LoginRequest, RegisterRequest } from '../types/auth.ts';
import { apiClient } from './client.ts';

export function loginUser(input: LoginRequest): Promise<AuthResult> {
  return apiClient.post<AuthResult>('/auth/login', input);
}

export function registerUser(input: RegisterRequest): Promise<AuthResult> {
  return apiClient.post<AuthResult>('/auth/register', input);
}
