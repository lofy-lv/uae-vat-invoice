import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { fetchMe, loginRequest, logoutRequest } from '../api/auth.js';
import { authKeys } from '../api/queryKeys.js';

export function useAuth() {
  const query = useQuery({
    queryKey: authKeys.me,
    queryFn: fetchMe,
    // The session only changes through login, logout or a 401, which all update this cache.
    staleTime: Infinity,
  });

  return {
    user: query.data ?? null,
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: loginRequest,
    onSuccess: (user) => queryClient.setQueryData(authKeys.me, user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: logoutRequest,
    // Even if the request fails (e.g. the session already expired), the user wants out.
    onSettled: () => {
      queryClient.removeQueries();
      queryClient.setQueryData(authKeys.me, null);
      navigate('/login', { replace: true });
    },
  });
}
