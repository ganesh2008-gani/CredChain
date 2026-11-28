import { useEffect, useState } from 'react';
import {
  DEMO_VERIFICATION_HISTORY,
  INITIAL_CERTIFICATES,
  INITIAL_NOTIFICATIONS,
  INITIAL_STUDENT_PROFILE,
} from '../data/studentDashboardData.js';
import {
  downloadStudentCertificatePdf,
  fetchStudentCertificates,
} from '../services/apiClient.js';
import DashboardLayout from '../components/dashboard/DashboardLayout.jsx';
import OverviewTab from '../components/dashboard/OverviewTab.jsx';
import CertificatesTab from '../components/dashboard/CertificatesTab.jsx';
import VerificationHistoryTab from '../components/dashboard/VerificationHistoryTab.jsx';
import NotificationsTab from '../components/dashboard/NotificationsTab.jsx';
import ProfileSettingsTab from '../components/dashboard/ProfileSettingsTab.jsx';

const PROFILE_STORAGE_KEY = 'credchain_demo_student_profile';
const NOTIF_STORAGE_KEY = 'credchain_demo_student_notifications';

function loadStoredJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function mapDbCertificate(cert) {
  let statusKey = 'pending';
  let verificationLabel = 'Pending Issuance';
  let verificationNote =
    'Queued by your institution registrar for final confirmation.';

  if (cert.status === 'revoked') {
    statusKey = 'revoked';
    verificationLabel = 'Revoked by Institution';
    verificationNote =
      cert.revokedReason ||
      'This certificate has been invalidated by the issuing institution.';
  } else if (cert.status === 'issued' && cert.blockchainVerified) {
    statusKey = 'issued';
    verificationLabel = 'Verified Credential';
    verificationNote =
      'Officially issued by your institution and confirmed on the verification registry.';
  } else if (cert.status === 'issued') {
    statusKey = 'pending';
    verificationLabel = 'Issued (Pending Verification Sync)';
    verificationNote =
      'Issued in your institution record; final registry anchoring is pending.';
  }

  return {
    id: cert.certificateCode,
    dbId: cert.id,
    title: cert.degreeTitle,
    category: cert.certificateType,
    institution: cert.institutionName,
    issuerCode: cert.department,
    issuedDate: cert.graduationDate || cert.issuedAt?.slice(0, 10),
    grade: cert.grade,
    statusKey,
    verificationLabel,
    verificationNote,
  };
}

export default function StudentDashboardPage({
  token,
  user,
  onBackToLanding,
  onLogout,
}) {
  const isAuthenticatedStudent = Boolean(token && user?.role === 'student');

  const [activeTab, setActiveTab] = useState('overview');
  const [studentProfile, setStudentProfile] = useState(() =>
    loadStoredJson(PROFILE_STORAGE_KEY, INITIAL_STUDENT_PROFILE)
  );
  const [certificates, setCertificates] = useState(INITIAL_CERTIFICATES);
  const [notifications, setNotifications] = useState(() =>
    loadStoredJson(NOTIF_STORAGE_KEY, INITIAL_NOTIFICATIONS)
  );

  useEffect(() => {
    if (!isAuthenticatedStudent) {
      setCertificates(INITIAL_CERTIFICATES);
      return;
    }

    let active = true;
    fetchStudentCertificates(token)
      .then((res) => {
        if (!active) return;
        if (res.student) {
          setStudentProfile((prev) => ({
            ...prev,
            id: res.student.studentCode,
            fullName: res.student.fullName,
            email: res.student.email,
            institution: res.student.institutionName,
            department: res.student.department,
            degreeProgram: res.student.course,
            graduationYear: String(res.student.graduationYear),
            accountStatus: 'Authenticated Student Session',
          }));
        }
        if (Array.isArray(res.certificates)) {
          setCertificates(res.certificates.map(mapDbCertificate));
        }
      })
      .catch(() => {
        // Keep demo fallback if API request fails
      });

    return () => {
      active = false;
    };
  }, [isAuthenticatedStudent, token]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(studentProfile)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [studentProfile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        NOTIF_STORAGE_KEY,
        JSON.stringify(notifications)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [notifications]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  const handleMarkAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  const handleResetDemoProfile = () => {
    setStudentProfile(INITIAL_STUDENT_PROFILE);
  };

  const handleLogoutClick = () => {
    try {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
      window.localStorage.removeItem(NOTIF_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    onLogout();
  };

  return (
    <DashboardLayout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      studentProfile={studentProfile}
      unreadCount={unreadCount}
      onBackToLanding={onBackToLanding}
      onLogout={handleLogoutClick}
    >
      {activeTab === 'overview' && (
        <OverviewTab
          studentProfile={studentProfile}
          certificates={certificates}
          verificationHistory={DEMO_VERIFICATION_HISTORY}
          unreadCount={unreadCount}
          onNavigateTab={setActiveTab}
        />
      )}

      {activeTab === 'certificates' && (
        <CertificatesTab
          certificates={certificates}
          studentProfile={studentProfile}
          onDownloadCertificate={
            isAuthenticatedStudent
              ? async (cert) => {
                  const blob = await downloadStudentCertificatePdf(
                    token,
                    cert.dbId || cert.id
                  );
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `${cert.id}.pdf`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  URL.revokeObjectURL(url);
                }
              : undefined
          }
        />
      )}

      {activeTab === 'history' && (
        <VerificationHistoryTab
          verificationHistory={DEMO_VERIFICATION_HISTORY}
        />
      )}

      {activeTab === 'notifications' && (
        <NotificationsTab
          notifications={notifications}
          onMarkAsRead={handleMarkAsRead}
          onMarkAllRead={handleMarkAllRead}
        />
      )}

      {activeTab === 'settings' && (
        <ProfileSettingsTab
          studentProfile={studentProfile}
          onSaveProfile={setStudentProfile}
          onResetDemoProfile={handleResetDemoProfile}
        />
      )}
    </DashboardLayout>
  );
}
