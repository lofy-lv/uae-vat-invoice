import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchBusiness, updateBusiness } from '../api/business.js';
import { businessKeys } from '../api/queryKeys.js';

export const DEFAULT_BUSINESS_NAME = 'Your business';

export function useBusinessProfile() {
  return useQuery({ queryKey: businessKeys.profile, queryFn: fetchBusiness });
}

export function useUpdateBusiness() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateBusiness,
    onSuccess: (data) => queryClient.setQueryData(businessKeys.profile, data),
  });
}

export const businessDisplayName = (profile) =>
  profile?.tradeName || profile?.legalName || DEFAULT_BUSINESS_NAME;
