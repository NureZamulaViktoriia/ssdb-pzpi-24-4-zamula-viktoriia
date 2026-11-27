import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { UI } from '../ui/strings.js';

const NAV_ITEMS = [
  { to: '/', label: UI.nav.overview, end: true },
  { to: '/data', label: UI.nav.data },
  { to: '/procedures', label: UI.nav.procedures },
  { to: '/functions', label: UI.nav.functions },
  { to: '/triggers', label: UI.nav.triggers },
  { to: '/exceptions', label: UI.nav.exceptions },
];

export default function Layout({ user, onLogout }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-title">{UI.app.name}</div>
          <div className="brand-sub">{UI.app.subtitle}</div>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          {user && (
            <div style={{ marginBottom: 8 }}>
              <div className="sidebar-user">{user.name || user.email}</div>
              <div>{user.email} ({user.role})</div>
            </div>
          )}
          <button type="button" className="btn btn-sm" style={{ width: '100%' }} onClick={onLogout}>
            {UI.app.logout}
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
