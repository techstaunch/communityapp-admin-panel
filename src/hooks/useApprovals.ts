import { useState, useEffect, useCallback, useMemo } from 'react';
import { apiGet, apiPost } from '../config/api';

interface PendingMember {
  id: string; // membershipId
  userId: string;
  joinedAt: string;
  user: {
    mobileNumber: string;
    profile?: {
      fullName: string;
      city: string;
      nativeVillage: string;
      surname: string;
      gotra: string;
    };
  };
}

interface UseApprovalsProps {
  communityId: string | null;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

const sortByLatest = (items: PendingMember[]): PendingMember[] => {
  return [...items].sort((a, b) => {
    const timeA = a.joinedAt ? new Date(a.joinedAt).getTime() : 0;
    const timeB = b.joinedAt ? new Date(b.joinedAt).getTime() : 0;
    const safeA = Number.isNaN(timeA) ? 0 : timeA;
    const safeB = Number.isNaN(timeB) ? 0 : timeB;
    return safeB - safeA;
  });
};

export const useApprovals = ({ communityId, showToast }: UseApprovalsProps) => {
  const [pendingRequests, setPendingRequests] = useState<PendingMember[]>([]);
  const [rejectedRequests, setRejectedRequests] = useState<PendingMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'rejected'>('pending');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchAllRequests = useCallback(async (commId: string, isCancelled?: () => boolean) => {
    setLoading(true);
    try {
      const [pendingRes, rejectedRes] = await Promise.all([
        apiGet(`/communities/${commId}/pending`),
        apiGet(`/communities/${commId}/rejected`),
      ]);
      if (isCancelled?.()) return;

      if (pendingRes.success && Array.isArray(pendingRes.data)) {
        setPendingRequests(sortByLatest(pendingRes.data));
      } else if (!pendingRes.success) {
        showToast(pendingRes.message || 'Failed to retrieve pending requests', 'error');
      }

      if (rejectedRes.success && Array.isArray(rejectedRes.data)) {
        setRejectedRequests(sortByLatest(rejectedRes.data));
      } else if (!rejectedRes.success) {
        showToast(rejectedRes.message || 'Failed to retrieve rejected requests', 'error');
      }
    } catch (err: any) {
      if (!isCancelled?.()) {
        showToast(err.message || 'Failed to retrieve join requests', 'error');
      }
    } finally {
      if (!isCancelled?.()) {
        setLoading(false);
      }
    }
  }, [showToast]);

  useEffect(() => {
    if (!communityId) {
      setPendingRequests([]);
      setRejectedRequests([]);
      return;
    }

    let cancelled = false;
    fetchAllRequests(communityId, () => cancelled);

    return () => {
      cancelled = true;
    };
  }, [communityId, fetchAllRequests]);

  const handleApprove = async (membershipId: string) => {
    if (!communityId) return;
    const currentTab = activeTab;
    setActioningId(membershipId);
    try {
      const res = await apiPost(`/communities/${communityId}/approve`, { membershipId });
      if (res.success) {
        showToast(
          currentTab === 'rejected'
            ? 'Membership request re-approved successfully'
            : 'Membership request approved successfully',
          'success'
        );
        if (currentTab === 'pending') {
          setPendingRequests(prev => prev.filter(req => req.id !== membershipId));
        } else {
          setRejectedRequests(prev => prev.filter(req => req.id !== membershipId));
        }
      } else {
        showToast(res.message || 'Approval failed', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Approval failed', 'error');
    } finally {
      setActioningId(null);
    }
  };

  const handleReject = async (membershipId: string) => {
    if (!communityId) return;
    setActioningId(membershipId);
    try {
      const res = await apiPost(`/communities/${communityId}/reject`, { membershipId });
      if (res.success) {
        showToast('Membership request rejected successfully', 'success');
        const targetReq = pendingRequests.find(req => req.id === membershipId);
        setPendingRequests(prev => prev.filter(req => req.id !== membershipId));
        if (targetReq) {
          setRejectedRequests(prev => sortByLatest([targetReq, ...prev]));
        }
      } else {
        showToast(res.message || 'Rejection failed', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Rejection failed', 'error');
    } finally {
      setActioningId(null);
    }
  };

  const activeRequests = activeTab === 'pending' ? pendingRequests : rejectedRequests;

  const requests = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) return activeRequests;

    return activeRequests.filter((req) => {
      const fullName = req.user?.profile?.fullName?.toLowerCase() || '';
      const mobile = req.user?.mobileNumber?.toLowerCase() || '';

      return fullName.includes(trimmed) || mobile.includes(trimmed);
    });
  }, [activeRequests, searchQuery]);

  return {
    requests,
    totalActiveCount: activeRequests.length,
    pendingCount: pendingRequests.length,
    rejectedCount: rejectedRequests.length,
    loading,
    actioningId,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    handleApprove,
    handleReject,
    refetchRequests: () => communityId && fetchAllRequests(communityId),
  };
};
export type { PendingMember };
