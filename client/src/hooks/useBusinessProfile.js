import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchBusiness, removeLogo, updateBusiness, uploadLogo } from '../api/business.js';
import { businessKeys } from '../api/queryKeys.js';

export const DEFAULT_BUSINESS_NAME = 'Your business';

export function useBusinessProfile() {
  return useQuery({ queryKey: businessKeys.profile, queryFn: fetchBusiness });
}

const useBusinessMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data) => queryClient.setQueryData(businessKeys.profile, data),
  });
};

export const useUpdateBusiness = () => useBusinessMutation(updateBusiness);
export const useUploadLogo = () => useBusinessMutation(uploadLogo);
export const useRemoveLogo = () => useBusinessMutation(removeLogo);

export const businessDisplayName = (profile) =>
  profile?.tradeName || profile?.legalName || DEFAULT_BUSINESS_NAME;
