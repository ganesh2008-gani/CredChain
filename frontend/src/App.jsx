import { useCallback, useEffect, useState } from 'react';
import { fetchCurrentUser, fetchHealthStatus } from './services/apiClient.js';
import HomePage from './pages/HomePage.jsx';
import StudentDashboardPage from './pages/StudentDashboardPage.jsx';
import InstitutionDashboardPage from './pages/InstitutionDashboardPage.jsx';
import EmployerDashboardPage from './pages/EmployerDashboardPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import RoleRestrictedView from './components/common/RoleRestrictedView.jsx';

const TOKEN_STORAGE_KEY = 'credchain_auth_token';
const DEMO_VIEW_KEY = 'credchain_active_view';

function resolveInitialView() {
  if (typeof window === 'undefined') return 'landing';
  if (window.location.hash === '#institution') return 'institution-dashboard';
  if (window.location.hash === '#employer') return 'employer-dashboard';
  if (window.location.hash === '#admin') return 'admin-dashboard';
  if (window.location.hash === '#dashboard') return 'student-dashboard';
  if (window.location.hash === '#restricted') return 'role-restricted';

  try {
    if (window.localStorage.getItem(TOKEN_STORAGE_KEY)) {
      return window.localStorage.getItem(DEMO_VIEW_KEY) || 'landing';
    }
    return window.localStorage.getItem(DEMO_VIEW_KEY) === 'student-dashboard'
      ? 'student-dashboard'
      : 'landing';
  } catch {
    return 'landing';
  }
}

export default function App() {
  const [activeView, setActiveView] = useState(resolveInitialView);
  const [authToken, setAuthToken] = useState(() => {
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(Boolean(authToken));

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

  // Verify persisted Bearer token against backend on initial mount
  useEffect(() => {
    if (!authToken) {
      setAuthChecking(false);
      return;
    }

    let active = true;
    fetchCurrentUser(authToken)
      .then((res) => {
        if (!active) return;
        setCurrentUser(res.user);
      })
      .catch(() => {
        if (!active) return;
        setAuthToken('');
        setCurrentUser(null);
        try {
          window.localStorage.removeItem(TOKEN_STORAGE_KEY);
        } catch {
          // Ignore storage error
        }
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });

    return () => {
      active = false;
    };
  }, [authToken]);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#institution') {
        setActiveView('institution-dashboard');
      } else if (window.location.hash === '#employer') {
        setActiveView('employer-dashboard');
      } else if (window.location.hash === '#admin') {
        setActiveView('admin-dashboard');
      } else if (window.location.hash === '#dashboard') {
        setActiveView('student-dashboard');
      } else if (window.location.hash === '#restricted') {
        setActiveView('role-restricted');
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

  const routeForUser = (user) => {
    if (!user) return 'landing';
    if (user.role === 'institution') return 'institution-dashboard';
    if (user.role === 'employer') return 'employer-dashboard';
    if (user.role === 'admin') return 'admin-dashboard';
    if (user.role === 'student') return 'student-dashboard';
    return 'role-restricted';
  };

  const handleAuthSuccess = (token, user) => {
    setAuthToken(token);
    setCurrentUser(user);
    const nextView = routeForUser(user);
    setActiveView(nextView);

    try {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      window.localStorage.setItem(DEMO_VIEW_KEY, nextView);
    } catch {
      // Ignore storage errors
    }

    window.location.hash =
      nextView === 'institution-dashboard'
        ? '#institution'
        : nextView === 'employer-dashboard'
          ? '#employer'
          : nextView === 'admin-dashboard'
            ? '#admin'
            : nextView === 'student-dashboard'
              ? '#dashboard'
              : '#restricted';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const enterStudentDemo = () => {
    setActiveView('student-dashboard');
    try {
      window.localStorage.setItem(DEMO_VIEW_KEY, 'student-dashboard');
    } catch {
      // Ignore storage errors
    }
    window.location.hash = '#dashboard';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCurrentUserPortal = () => {
    const nextView = routeForUser(currentUser);
    setActiveView(nextView);
    window.location.hash =
      nextView === 'institution-dashboard'
        ? '#institution'
        : nextView === 'employer-dashboard'
          ? '#employer'
          : nextView === 'admin-dashboard'
            ? '#admin'
            : nextView === 'student-dashboard'
              ? '#dashboard'
              : '#restricted';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToLanding = () => {
    setActiveView('landing');
    window.location.hash = '#home';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = useCallback(() => {
    setAuthToken('');
    setCurrentUser(null);
    setActiveView('landing');
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(DEMO_VIEW_KEY);
    } catch {
      // Ignore storage errors
    }
    window.location.hash = '#home';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (authChecking && activeView !== 'landing') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060B18] text-sm font-medium text-slate-300">
        Verifying CredChain session...
      </div>
    );
  }

  // Strictly block non-institution users from the Institution Dashboard
  if (activeView === 'institution-dashboard') {
    if (!currentUser || currentUser.role !== 'institution') {
      return (
        <RoleRestrictedView
          user={currentUser}
          attemptedArea="Institution Dashboard"
          onBackToLanding={navigateToLanding}
          onOpenOwnPortal={openCurrentUserPortal}
          onLogout={handleLogout}
        />
      );
    }

    return (
      <InstitutionDashboardPage
        token={authToken}
        user={currentUser}
        health={health}
        healthError={healthError}
        healthLoading={healthLoading}
        onRecheckHealth={checkBackend}
        onBackToLanding={navigateToLanding}
        onLogout={handleLogout}
      />
    );
  }

  if (activeView === 'employer-dashboard') {
    if (!currentUser || currentUser.role !== 'employer') {
      return (
        <RoleRestrictedView
          user={currentUser}
          attemptedArea="Employer Dashboard"
          onBackToLanding={navigateToLanding}
          onOpenOwnPortal={openCurrentUserPortal}
          onLogout={handleLogout}
        />
      );
    }

    return (
      <EmployerDashboardPage
        token={authToken}
        user={currentUser}
        health={health}
        healthError={healthError}
        healthLoading={healthLoading}
        onRecheckHealth={checkBackend}
        onBackToLanding={navigateToLanding}
        onLogout={handleLogout}
      />
    );
  }

  if (activeView === 'admin-dashboard') {
    if (!currentUser || currentUser.role !== 'admin') {
      return (
        <RoleRestrictedView
          user={currentUser}
          attemptedArea="Admin Dashboard"
          onBackToLanding={navigateToLanding}
          onOpenOwnPortal={openCurrentUserPortal}
          onLogout={handleLogout}
        />
      );
    }

    return (
      <AdminDashboardPage
        token={authToken}
        user={currentUser}
        health={health}
        healthError={healthError}
        healthLoading={healthLoading}
        onRecheckHealth={checkBackend}
        onBackToLanding={navigateToLanding}
        onLogout={handleLogout}
      />
    );
  }

  if (activeView === 'role-restricted') {
    return (
      <RoleRestrictedView
        user={currentUser}
        attemptedArea="Role Portal"
        onBackToLanding={navigateToLanding}
        onOpenOwnPortal={openCurrentUserPortal}
        onLogout={handleLogout}
      />
    );
  }

  if (activeView === 'student-dashboard') {
    return (
      <StudentDashboardPage
        token={authToken}
        user={currentUser}
        onBackToLanding={navigateToLanding}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <HomePage
      currentUser={currentUser}
      health={health}
      healthError={healthError}
      healthLoading={healthLoading}
      onRecheckHealth={checkBackend}
      onAuthSuccess={handleAuthSuccess}
      onOpenPortal={openCurrentUserPortal}
      onEnterStudentDemo={enterStudentDemo}
    />
  );
}
