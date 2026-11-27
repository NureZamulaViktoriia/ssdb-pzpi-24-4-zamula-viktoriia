import React, { useState } from 'react';
import { demoApi } from '../api/demoApi.js';
import { ApiError } from '../api/client.js';
import { UI } from '../ui/strings.js';

export default function LoginPage({ onLoginSuccess, showError, showToast }) {
  const [email, setEmail] = useState('admin@rackguard.local');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await demoApi.login(email.trim(), password);
      if (!data?.user || data.user.role !== 'Admin') {
        showError(new ApiError({
          status: 403,
          code: 403,
          source: 'api',
          message: UI.login.adminRequired,
        }));
        return;
      }
      showToast(UI.login.success);
      onLoginSuccess(data.token, data.user);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1 className="page-title" style={{ marginBottom: 4 }}>{UI.login.title}</h1>
        <p className="card-subtitle">{UI.login.subtitle}</p>

        <div className="field" style={{ marginBottom: 12 }}>
          <label htmlFor="login-email">{UI.login.email}</label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
          />
        </div>

        <div className="field" style={{ marginBottom: 16 }}>
          <label htmlFor="login-password">{UI.login.password}</label>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? UI.login.submitting : UI.login.submit}
        </button>
      </form>
    </div>
  );
}
