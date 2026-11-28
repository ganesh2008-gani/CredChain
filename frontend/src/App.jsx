import { useCallback, useEffect, useState } from 'react';
import { fetchHealthStatus } from './services/apiClient.js';
import HomePage from './pages/HomePage.jsx';
import StudentDashboardPage from './pages/StudentDashboardPage.jsx';

const SESSION_KEY = 'credchain_active_view';

function resolveInitialView() {
  if (typeof window === 'undefined') return 'landing';
  if (window.location.hash === '#dashboard') return 'student-dashboard';
  try {
    return window.localStorage.getItem(SESSION_KEY) === 'student-dashboard'
      ? 'student-dashboard'
      : 'landing';
  } catch {
    return 'landing';
  }
}

export default function App() {
  const [activeView, setActiveView] = useState(resolveInitialView);
  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState('');
  const [healthLoading, setHealthLoading] = useState(true);

  const checkBackend = useCallback(async () => {
    setHealthLoading(true);
    setHealthError('');
    try {
      const data = await fetchHealthStatus();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setHealthError(err.message || 'Unable to reach backend API');
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    checkBackend();
  }, [checkBackend]);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#dashboard') {
        setActiveView('student-dashboard');
      } else if (
        window.location.hash === '' ||
        window.location.hash === '#home'
      ) {
        setActiveView('landing');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const enterStudentDashboard = () => {
    setActiveView('student-dashboard');
    try {
      window.localStorage.setItem(SESSION_KEY, 'student-dashboard');
    } catch {
      // Ignore storage errors
    }
    window.location.hash = '#dashboard';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToLanding = () => {
    setActiveView('landing');
    window.location.hash = '#home';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setActiveView('landing');
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
    window.location.hash = '#home';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (activeView === 'student-dashboard') {
    return (
      <StudentDashboardPage
        health={health}
        healthError={healthError}
        healthLoading={healthLoading}
        onRecheckHealth={checkBackend}
        onBackToLanding={navigateToLanding}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <HomePage
      health={health}
      healthError={healthError}
      healthLoading={healthLoading}
      onRecheckHealth={checkBackend}
      onEnterStudentDashboard={enterStudentDashboard}
    />
  );
}
