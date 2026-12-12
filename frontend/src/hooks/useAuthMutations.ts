import { useMutation } from '@tanstack/react-query';
import { loginUser, registerUser } from '../api/auth.api.ts';
import { LoginRequest, RegisterRequest } from '../types/auth.ts';
import { useAuth } from './useAuth.ts';

export function useLoginMutation() {
  const { loginSession } = useAuth();

  return useMutation({
    mutationFn: (input: LoginRequest) => loginUser(input),
    onSuccess: (result) => {
      loginSession(result);
    },
  });
}

export function useRegisterMutation() {
  const { loginSession } = useAuth();

  return useMutation({
    mutationFn: (input: RegisterRequest) => registerUser(input),
    onSuccess: (result) => {
      loginSession(result);
    },
  });
}
