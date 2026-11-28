import { useCallback, useEffect, useState } from 'react';
import {
  fetchInstitutionOverview,
  fetchInstitutionProfile,
} from '../services/apiClient.js';
import InstitutionLayout from '../components/institution/InstitutionLayout.jsx';
import InstitutionOverviewTab from '../components/institution/InstitutionOverviewTab.jsx';
import StudentManagementTab from '../components/institution/StudentManagementTab.jsx';
import IssueCertificateTab from '../components/institution/IssueCertificateTab.jsx';
import InstitutionCertificatesTab from '../components/institution/InstitutionCertificatesTab.jsx';
import InstitutionProfileTab from '../components/institution/InstitutionProfileTab.jsx';
import ToastBanner from '../components/common/ToastBanner.jsx';

export default function InstitutionDashboardPage({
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

  const [institutionProfile, setInstitutionProfile] = useState(
    user?.institution || null
  );
  const [profileLoading, setProfileLoading] = useState(true);

  const [preselectedStudent, setPreselectedStudent] = useState(null);
  const [notice, setNotice] = useState(null);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError('');
    try {
      const res = await fetchInstitutionOverview(token);
      setOverview(res.overview);
    } catch (err) {
      if (err.status === 401) {
        onLogout();
        return;
      }
      setOverviewError(err.message || 'Unable to load institution overview.');
    } finally {
      setOverviewLoading(false);
    }
  }, [token, onLogout]);

  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    try {
      const res = await fetchInstitutionProfile(token);
      setInstitutionProfile(res.profile);
    } catch {
      // Fall back to user.institution from login payload if profile fetch fails
    } finally {
      setProfileLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadOverview();
    loadProfile();
  }, [loadOverview, loadProfile]);

  const handleIssueForStudent = (student) => {
    setPreselectedStudent(student);
    setActiveTab('issue');
  };

  return (
    <InstitutionLayout
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        setNotice(null);
      }}
      user={user}
      institutionProfile={institutionProfile}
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
          <InstitutionOverviewTab
            overview={overview}
            loading={overviewLoading}
            error={overviewError}
            onRetry={loadOverview}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'students' && (
          <StudentManagementTab
            token={token}
            onNotify={setNotice}
            onIssueForStudent={handleIssueForStudent}
            onDataChanged={loadOverview}
          />
        )}

        {activeTab === 'issue' && (
          <IssueCertificateTab
            token={token}
            institutionProfile={institutionProfile}
            preselectedStudent={preselectedStudent}
            onClearPreselected={() => setPreselectedStudent(null)}
            onNotify={setNotice}
            onIssuedSuccess={() => {
              loadOverview();
              setActiveTab('certificates');
            }}
          />
        )}

        {activeTab === 'certificates' && (
          <InstitutionCertificatesTab
            token={token}
            onNotify={setNotice}
            onDataChanged={loadOverview}
          />
        )}

        {activeTab === 'profile' && (
          <InstitutionProfileTab
            token={token}
            profile={institutionProfile}
            loading={profileLoading}
            onProfileUpdated={(updated) => {
              setInstitutionProfile(updated);
              loadOverview();
            }}
            onNotify={setNotice}
          />
        )}
      </div>
    </InstitutionLayout>
  );
}
