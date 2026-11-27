import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import {
  clearSession,
  getSavedUser,
  getToken,
  saveSession,
  setUnauthorizedHandler,
} from './api/client.js';
import Layout from './components/Layout.jsx';
import ErrorModal from './components/ErrorModal.jsx';
import Toast from './components/Toast.jsx';
import LoginPage from './pages/LoginPage.jsx';
import OverviewPage from './pages/OverviewPage.jsx';
import DataPage from './pages/DataPage.jsx';
import ProceduresPage from './pages/ProceduresPage.jsx';
import FunctionsPage from './pages/FunctionsPage.jsx';
import TriggersPage from './pages/TriggersPage.jsx';
import ExceptionsPage from './pages/ExceptionsPage.jsx';

export default function App() {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => getToken());
  const [user, setUser] = useState(() => getSavedUser());
  const [modalError, setModalError] = useState(null);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3500);
  }, []);

  const showError = useCallback((err) => {
    setModalError(err);
  }, []);

  const handleLogout = useCallback(() => {
    clearSession();
    setToken(null);
    setUser(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
      navigate('/login', { replace: true });
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate]);

  const handleLoginSuccess = (jwt, loggedUser) => {
    saveSession(jwt, loggedUser);
    setToken(jwt);
    setUser(loggedUser);
    navigate('/', { replace: true });
  };

  const pageProps = { showError, showToast };

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={
            token ? (
              <Navigate to="/" replace />
            ) : (
              <LoginPage onLoginSuccess={handleLoginSuccess} showError={showError} showToast={showToast} />
            )
          }
        />
        <Route
          path="/"
          element={token ? <Layout user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />}
        >
          <Route index element={<OverviewPage {...pageProps} />} />
          <Route path="data" element={<DataPage {...pageProps} />} />
          <Route path="procedures" element={<ProceduresPage {...pageProps} />} />
          <Route path="functions" element={<FunctionsPage {...pageProps} />} />
          <Route path="triggers" element={<TriggersPage {...pageProps} />} />
          <Route path="exceptions" element={<ExceptionsPage {...pageProps} />} />
        </Route>
        <Route path="*" element={<Navigate to={token ? '/' : '/login'} replace />} />
      </Routes>

      <ErrorModal error={modalError} onClose={() => setModalError(null)} />
      <Toast message={toast} />
    </>
  );
}
