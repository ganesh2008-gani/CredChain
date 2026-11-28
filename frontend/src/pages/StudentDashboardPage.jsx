import { useEffect, useState } from 'react';
import {
  DEMO_VERIFICATION_HISTORY,
  INITIAL_CERTIFICATES,
  INITIAL_NOTIFICATIONS,
  INITIAL_STUDENT_PROFILE,
} from '../data/studentDashboardData.js';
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

export default function StudentDashboardPage({
  health,
  healthError,
  healthLoading,
  onRecheckHealth,
  onBackToLanding,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [studentProfile, setStudentProfile] = useState(() =>
    loadStoredJson(PROFILE_STORAGE_KEY, INITIAL_STUDENT_PROFILE)
  );
  const [notifications, setNotifications] = useState(() =>
    loadStoredJson(NOTIF_STORAGE_KEY, INITIAL_NOTIFICATIONS)
  );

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
      health={health}
      healthError={healthError}
      healthLoading={healthLoading}
      onRecheckHealth={onRecheckHealth}
      onBackToLanding={onBackToLanding}
      onLogout={handleLogoutClick}
    >
      {activeTab === 'overview' && (
        <OverviewTab
          studentProfile={studentProfile}
          certificates={INITIAL_CERTIFICATES}
          verificationHistory={DEMO_VERIFICATION_HISTORY}
          unreadCount={unreadCount}
          health={health}
          healthError={healthError}
          healthLoading={healthLoading}
          onRecheckHealth={onRecheckHealth}
          onNavigateTab={setActiveTab}
        />
      )}

      {activeTab === 'certificates' && (
        <CertificatesTab
          certificates={INITIAL_CERTIFICATES}
          studentProfile={studentProfile}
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
