import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SavingsRepository } from '@/storage/repositories';
import { SavingsBucket } from '@/models/finance';
import { notifySavingsMilestone } from '@/services/notificationService';

export const useSavings = () => {
  const client = useQueryClient();
  const buckets = useQuery({ queryKey: ['savings'], queryFn: SavingsRepository.list });

  const updateBucket = useMutation({
    mutationFn: (bucket: SavingsBucket) => SavingsRepository.update(bucket),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ['savings'] });
      variables.milestonePercents.forEach(percent => {
        const progress = (variables.currentAmount / variables.targetAmount) * 100;
        if (progress >= percent) notifySavingsMilestone(variables.name, percent);
      });
    }
  });

  return {
    buckets: buckets.data ?? [],
    isLoading: buckets.isLoading,
    updateBucket: updateBucket.mutateAsync
  };
};
