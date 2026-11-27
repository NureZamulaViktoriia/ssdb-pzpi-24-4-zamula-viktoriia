import React, { useCallback, useEffect, useState } from 'react';
import { demoApi } from '../api/demoApi.js';
import DataTable from '../components/DataTable.jsx';
import Loader from '../components/Loader.jsx';
import { UI } from '../ui/strings.js';

const TABLE_KEYS = [
  'users',
  'rooms',
  'doors',
  'access_requests',
  'door_events',
  'vw_anomalies',
  'vw_active_permissions',
];

const RELATED_SORTABLE = ['requestId', 'userName', 'roomName', 'startTime', 'endTime', 'status', 'eventCount'];

export default function DataPage({ showError }) {
  const [tab, setTab] = useState('tables');
  const [tableKey, setTableKey] = useState('users');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sortBy, setSortBy] = useState('');
  const [sortDir, setSortDir] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, size, sortBy, sortDir };
      const res = tab === 'tables'
        ? await demoApi.getTable(tableKey, params)
        : await demoApi.getRelated(params);
      setData(res);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }, [tab, tableKey, page, size, sortBy, sortDir, showError]);

  useEffect(() => {
    load();
  }, [load]);

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setPage(0);
    setSortBy('');
    setSortDir('');
  };

  const handleTableChange = (nextKey) => {
    setTableKey(nextKey);
    setPage(0);
    setSortBy('');
    setSortDir('');
  };

  const handleSort = (col) => {
    const currentSortBy = sortBy || data?.sortBy || '';
    const currentSortDir = sortDir || data?.sortDir || 'asc';
    const nextDir = currentSortBy === col && currentSortDir === 'asc' ? 'desc' : 'asc';
    setSortBy(col);
    setSortDir(nextDir);
    setPage(0);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{UI.data.title}</h1>
          <p className="page-desc">{UI.data.desc}</p>
        </div>
        <button type="button" className="btn" onClick={load} disabled={loading}>
          {UI.app.refresh}
        </button>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn${tab === 'tables' ? ' active' : ''}`}
          onClick={() => switchTab('tables')}
        >
          {UI.data.tabTables}
        </button>
        <button
          type="button"
          className={`tab-btn${tab === 'related' ? ' active' : ''}`}
          onClick={() => switchTab('related')}
        >
          {UI.data.tabRelated}
        </button>
      </div>

      <div className="card">
        {tab === 'tables' && (
          <div className="field" style={{ maxWidth: 420, marginBottom: 14 }}>
            <label htmlFor="table-select">{UI.data.selectTable}</label>
            <select
              id="table-select"
              value={tableKey}
              onChange={(e) => handleTableChange(e.target.value)}
            >
              {TABLE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {UI.data.tables[key]}
                </option>
              ))}
            </select>
          </div>
        )}

        {loading && <Loader />}

        {data && (
          <DataTable
            columns={data.columns}
            rows={data.items}
            sortBy={data.sortBy}
            sortDir={data.sortDir}
            onSort={handleSort}
            sortableColumns={tab === 'related' ? RELATED_SORTABLE : undefined}
            page={data.page}
            size={data.size}
            total={data.total}
            onPageChange={setPage}
            onSizeChange={(newSize) => {
              setSize(newSize);
              setPage(0);
            }}
          />
        )}
      </div>
    </div>
  );
}
