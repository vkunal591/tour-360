'use client';

import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import type { BranchSessionOption, ParticipantsResult } from './streaming.model';

export function useLiveConsoleQueries(
  accessToken: string | null,
  sessionId: string,
  hasActiveBroadcast: boolean,
) {
  const sessionsQuery = useQuery({
    queryKey: ['branch', 'sessions'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BranchSessionOption[]>(ENDPOINTS.BRANCH.SESSIONS)).data,
  });

  const participantsQuery = useQuery({
    queryKey: ['session', 'participants', sessionId],
    enabled: Boolean(accessToken && sessionId),
    refetchInterval: hasActiveBroadcast ? 10_000 : false,
    queryFn: async () =>
      (await apiClient.get<ParticipantsResult>(ENDPOINTS.SESSIONS.PARTICIPANTS(sessionId))).data,
  });

  return {
    sessions: sessionsQuery.data ?? [],
    loadingSessions: sessionsQuery.isLoading,
    sessionsError: sessionsQuery.isError ? sessionsQuery.error : null,
    refetchSessions: sessionsQuery.refetch,
    participantState: participantsQuery.data,
    refetchParticipants: participantsQuery.refetch,
  };
}
