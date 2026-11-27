import React, { useCallback, useEffect, useState } from 'react';
import { demoApi } from '../api/demoApi.js';
import Loader from '../components/Loader.jsx';
import { UI } from '../ui/strings.js';
import { formatNumber } from '../ui/format.js';

export default function OverviewPage({ showError }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await demoApi.getOverview();
      setData(res);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{UI.overview.title}</h1>
          <p className="page-desc">{UI.overview.desc}</p>
        </div>
        <button type="button" className="btn" onClick={load} disabled={loading}>
          {UI.app.refresh}
        </button>
      </div>

      {loading && <Loader />}

      {data && (
        <>
          <div className="card">
            <h2 className="card-title">{UI.overview.activeUsersSection}</h2>
            <div className="grid-3">
              {data.activeUsersByRole.map((item) => (
                <div className="stat-card" key={item.role}>
                  <div className="stat-label">{item.role}</div>
                  <div className="stat-value">{formatNumber(item.activeCount)}</div>
                </div>
              ))}
              <div className="stat-card">
                <div className="stat-label">{UI.overview.eventsAfterAvgLabel}</div>
                <div className="stat-value">{formatNumber(data.eventsAfterAverageCount)}</div>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">{UI.overview.approvedRoomsSection}</h2>
            <div className="table-wrap">
              {data.approvedRequestsByRoom.length === 0 ? (
                <div className="empty-state">{UI.app.empty}</div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>{UI.overview.roomCol}</th>
                      <th>{UI.overview.approvedCountCol}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.approvedRequestsByRoom.map((row) => (
                      <tr key={row.roomId}>
                        <td>{row.roomId}</td>
                        <td>{row.roomName}</td>
                        <td><strong>{formatNumber(row.approvedCount)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
