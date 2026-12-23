import { useState, useEffect, useCallback } from 'react';
import { apiGet } from '../config/api';
import { sortByLatest } from '../utils/sort';

interface StatsData {
  totalMembers: number;
  pendingRequests: number;
  recentMembers: Array<{
    id: string;
    joinedAt: string;
    user: {
      mobileNumber: string;
      profile?: {
        fullName: string;
        city: string;
        profilePhotoUrl?: string | null;
      };
    };
  }>;
}

interface UseDashboardProps {
  communityId: string | null;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export const useDashboard = ({ communityId, showToast }: UseDashboardProps) => {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchStats = useCallback(async (commId: string) => {
    setLoading(true);
    try {
      const res = await apiGet(`/admin/${commId}/dashboard`);
      if (res.success && res.data) {
        const data: StatsData = res.data;
        setStats({
          ...data,
          recentMembers: Array.isArray(data.recentMembers)
            ? sortByLatest(data.recentMembers, (m) => m.joinedAt)
            : [],
        });
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to load dashboard statistics', 'error');
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (communityId) {
      fetchStats(communityId);
    }
  }, [communityId, fetchStats]);

  return {
    stats,
    loading,
    refetchStats: () => communityId && fetchStats(communityId),
  };
};
export type { StatsData };
