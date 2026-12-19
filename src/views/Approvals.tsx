import React, { useState } from 'react';
import { UserCheck, UserX, Clock, ClipboardList, Search } from 'lucide-react';
import { useApprovals } from '../hooks/useApprovals';
import { ConfirmModal } from '../components/ConfirmModal';
import { styles } from '../styles/Approvals.styles';

interface ApprovalsProps {
  communityId: string | null;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

const formatRequestDate = (dateStr?: string) => {
  if (!dateStr) return 'N/A';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const Approvals: React.FC<ApprovalsProps> = ({ communityId, showToast }) => {
  const [rejectTarget, setRejectTarget] = useState<{ id: string; name: string } | null>(null);

  const {
    requests,
    totalActiveCount,
    pendingCount,
    rejectedCount,
    loading,
    actioningId,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    handleApprove,
    handleReject,
  } = useApprovals({ communityId, showToast });

  return (
    <div className="glass-panel animate-fade-in" style={styles.card}>
      <div style={styles.header}>
        <div style={styles.titleInfo}>
          <ClipboardList size={22} color="var(--accent)" />
          <h2 style={styles.title}>
            {activeTab === 'pending' ? 'Pending Join Requests' : 'Rejected Join Requests'}
          </h2>
        </div>
        <p style={styles.subtitle}>
          {activeTab === 'pending'
            ? 'Review new signups requesting to join the community directory'
            : 'Review previously rejected applications. You can re-approve them to add them to the directory.'}
        </p>
      </div>

      {/* Sub tabs selector */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '12px', marginBottom: '16px' }}>
        <button
          onClick={() => setActiveTab('pending')}
          className="btn"
          style={{
            background: activeTab === 'pending' ? 'var(--accent-glow)' : 'transparent',
            borderColor: activeTab === 'pending' ? 'var(--accent)' : 'transparent',
            borderWidth: '1px',
            borderStyle: 'solid',
            color: activeTab === 'pending' ? 'var(--text-accent)' : 'var(--text-secondary)',
            fontSize: '0.8rem',
            padding: '6px 16px',
            borderRadius: 'var(--radius-sm)',
            cursor: 'pointer',
          }}
        >
          Pending ({pendingCount})
        </button>
        <button
          onClick={() => setActiveTab('rejected')}
          className="btn"
          style={{
            background: activeTab === 'rejected' ? 'var(--accent-glow)' : 'transparent',
            borderColor: activeTab === 'rejected' ? 'var(--accent)' : 'transparent',
            borderWidth: '1px',
            borderStyle: 'solid',
            color: activeTab === 'rejected' ? 'var(--text-accent)' : 'var(--text-secondary)',
            fontSize: '0.8rem',
            padding: '6px 16px',
            borderRadius: 'var(--radius-sm)',
            cursor: 'pointer',
          }}
        >
          Rejected ({rejectedCount})
        </button>
      </div>

      {/* Search bar */}
      <div style={styles.searchBarWrapper}>
        <Search size={18} style={styles.searchIcon} />
        <input
          type="text"
          placeholder="Search by applicant name or mobile number..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={styles.searchInput}
          className="form-input"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            style={styles.clearSearchBtn}
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <div style={styles.loadingState}>
          <Clock className="animate-spin" size={24} color="var(--text-muted)" />
          <span>Retrieving join applications...</span>
        </div>
      ) : requests.length > 0 ? (
        <div style={styles.tableWrapper}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Contact Info</th>
                <th>Gotra & Surname</th>
                <th>Request Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => {
                const profile = req.user?.profile;
                const isWorking = actioningId === req.id;
                return (
                  <tr key={req.id}>
                    <td>
                      <div style={styles.applicantName}>
                        {profile?.fullName || 'Anonymous Profile'}
                      </div>
                      <div style={styles.applicantLocation}>
                        {profile?.city ? `${profile.city}` : 'No location specified'}
                      </div>
                    </td>
                    <td>
                      <div style={styles.mobileNo}>{req.user?.mobileNumber || 'N/A'}</div>
                    </td>
                    <td>
                      <div style={styles.gotraDetails}>
                        {profile?.gotra || 'N/A'} • {profile?.surname || 'N/A'}
                      </div>
                    </td>
                    <td>
                      <div style={styles.dateText}>
                        {formatRequestDate(req.joinedAt)}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={styles.actions}>
                        <button
                          onClick={() => handleApprove(req.id)}
                          className="btn"
                          style={styles.approveBtn}
                          disabled={isWorking}
                        >
                          <UserCheck size={14} />
                          <span>{activeTab === 'rejected' ? 'Re-Approve' : 'Approve'}</span>
                        </button>
                        {activeTab === 'pending' && (
                          <button
                            onClick={() =>
                              setRejectTarget({
                                id: req.id,
                                name: profile?.fullName || req.user?.mobileNumber || 'this applicant',
                              })
                            }
                            className="btn"
                            style={styles.rejectBtn}
                            disabled={isWorking}
                          >
                            <UserX size={14} />
                            <span>Reject</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : totalActiveCount > 0 && searchQuery.trim() ? (
        <div style={styles.emptyState}>
          <Search size={36} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
          <h3>No matching requests</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            No {activeTab === 'pending' ? 'pending' : 'rejected'} requests match "{searchQuery.trim()}".
          </p>
        </div>
      ) : (
        <div style={styles.emptyState}>
          <UserCheck size={40} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
          <h3>All caught up!</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            There are no {activeTab === 'pending' ? 'pending' : 'rejected'} join requests currently waiting for admin review.
          </p>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(rejectTarget)}
        title="Reject Join Request"
        message="Are you sure you want to reject this join request? You can still re-approve it later from the Rejected tab."
        itemName={rejectTarget?.name}
        confirmText="Reject"
        confirmVariant="danger"
        loading={Boolean(rejectTarget && actioningId === rejectTarget.id)}
        onConfirm={async () => {
          if (!rejectTarget) return;
          await handleReject(rejectTarget.id);
          setRejectTarget(null);
        }}
        onCancel={() => setRejectTarget(null)}
      />
    </div>
  );
};

export default Approvals;
