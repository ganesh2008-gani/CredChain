import { useCallback, useEffect, useState } from 'react';
import {
  fetchEmployerOverview,
  fetchEmployerProfile,
} from '../services/apiClient.js';
import EmployerLayout from '../components/employer/EmployerLayout.jsx';
import EmployerOverviewTab from '../components/employer/EmployerOverviewTab.jsx';
import CandidateSearchTab from '../components/employer/CandidateSearchTab.jsx';
import VerifyCertificateTab from '../components/employer/VerifyCertificateTab.jsx';
import EmployerHistoryTab from '../components/employer/EmployerHistoryTab.jsx';
import EmployerProfileTab from '../components/employer/EmployerProfileTab.jsx';
import ToastBanner from '../components/common/ToastBanner.jsx';

export default function EmployerDashboardPage({
  token,
  user,
  health,
  healthError,
  healthLoading,
  onRecheckHealth,
  onBackToLanding,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState('');

  const [employerProfile, setEmployerProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const [prefillCertificateCode, setPrefillCertificateCode] = useState('');
  const [notice, setNotice] = useState(null);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError('');
    try {
      const res = await fetchEmployerOverview(token);
      setOverview(res.overview);
    } catch (err) {
      if (err.status === 401) {
        onLogout();
        return;
      }
      setOverviewError(err.message || 'Unable to load employer overview.');
    } finally {
      setOverviewLoading(false);
    }
  }, [token, onLogout]);

  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    try {
      const res = await fetchEmployerProfile(token);
      setEmployerProfile(res.profile);
    } catch {
      // Fall back gracefully
    } finally {
      setProfileLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadOverview();
    loadProfile();
  }, [loadOverview, loadProfile]);

  const handleVerifyFromCandidate = (code) => {
    setPrefillCertificateCode(code);
    setActiveTab('verify');
  };

  return (
    <EmployerLayout
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        setNotice(null);
      }}
      user={user}
      employerProfile={employerProfile}
      health={health}
      healthError={healthError}
      healthLoading={healthLoading}
      onRecheckHealth={onRecheckHealth}
      onBackToLanding={onBackToLanding}
      onLogout={onLogout}
    >
      <div className="space-y-5">
        <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

        {activeTab === 'overview' && (
          <EmployerOverviewTab
            overview={overview}
            loading={overviewLoading}
            error={overviewError}
            onRetry={loadOverview}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'candidates' && (
          <CandidateSearchTab
            token={token}
            onNotify={setNotice}
            onVerifyCertificateCode={handleVerifyFromCandidate}
          />
        )}

        {activeTab === 'verify' && (
          <VerifyCertificateTab
            token={token}
            initialCode={prefillCertificateCode}
            onClearInitialCode={() => setPrefillCertificateCode('')}
            onVerifiedLogged={loadOverview}
            onNotify={setNotice}
          />
        )}

        {activeTab === 'history' && <EmployerHistoryTab token={token} />}

        {activeTab === 'profile' && (
          <EmployerProfileTab
            token={token}
            profile={employerProfile}
            loading={profileLoading}
            onProfileUpdated={(updated) => {
              setEmployerProfile(updated);
              loadOverview();
            }}
            onNotify={setNotice}
          />
        )}
      </div>
    </EmployerLayout>
  );
}
