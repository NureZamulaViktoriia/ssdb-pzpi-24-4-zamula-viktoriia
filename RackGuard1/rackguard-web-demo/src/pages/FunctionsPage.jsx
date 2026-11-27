import React, { useEffect, useState } from 'react';
import { demoApi } from '../api/demoApi.js';
import DataTable from '../components/DataTable.jsx';
import ExecutionResult from '../components/ExecutionResult.jsx';
import Loader from '../components/Loader.jsx';
import { UI } from '../ui/strings.js';
import { formatNumber } from '../ui/format.js';

export default function FunctionsPage({ showError, showToast }) {
  const [lookups, setLookups] = useState(null);
  const [roomName, setRoomName] = useState('');
  const [role, setRole] = useState('Admin');

  const [approvedRes, setApprovedRes] = useState(null);
  const [activeRes, setActiveRes] = useState(null);
  const [afterAvgRes, setAfterAvgRes] = useState(null);
  const [loadingKey, setLoadingKey] = useState('');

  useEffect(() => {
    demoApi.getLookups()
      .then((lk) => {
        setLookups(lk);
        if (lk.rooms.length > 0) setRoomName(lk.rooms[0].name);
        if (lk.roles.length > 0) setRole(lk.roles[0]);
      })
      .catch(showError);
  }, [showError]);

  const callApproved = async (e) => {
    e.preventDefault();
    if (!roomName) return;
    setLoadingKey('approved');
    try {
      const res = await demoApi.fnApprovedByRoom(roomName);
      setApprovedRes({
        ok: true,
        object: res.object,
        value: res.value,
        messages: [`${UI.functions.resultValue}: ${formatNumber(res.value)}`],
      });
      showToast(UI.functions.successToast);
    } catch (err) {
      showError(err);
    } finally {
      setLoadingKey('');
    }
  };

  const callActive = async (e) => {
    e.preventDefault();
    setLoadingKey('active');
    try {
      const res = await demoApi.fnActiveUsersByRole(role);
      setActiveRes({
        ok: true,
        object: res.object,
        value: res.value,
        messages: [`${UI.functions.resultValue}: ${formatNumber(res.value)}`],
      });
      showToast(UI.functions.successToast);
    } catch (err) {
      showError(err);
    } finally {
      setLoadingKey('');
    }
  };

  const callAfterAvg = async () => {
    setLoadingKey('afterAvg');
    try {
      const res = await demoApi.fnEventsAfterAverageTime();
      setAfterAvgRes({
        ok: true,
        object: res.object,
        rows: res.rows || [],
        messages: [`${UI.functions.rowsFound}: ${formatNumber((res.rows || []).length)}`],
      });
      showToast(UI.functions.successToast);
    } catch (err) {
      showError(err);
    } finally {
      setLoadingKey('');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{UI.functions.title}</h1>
          <p className="page-desc">{UI.functions.desc}</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">{UI.functions.approvedTitle}</h2>
          <p className="card-subtitle">{UI.functions.approvedDesc}</p>
          <form onSubmit={callApproved}>
            <div className="field" style={{ marginBottom: 12 }}>
              <label>{UI.functions.roomLabel}</label>
              <select value={roomName} onChange={(e) => setRoomName(e.target.value)} required>
                {(lookups?.rooms || []).map((r) => (
                  <option key={r.roomId} value={r.name}>{r.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" disabled={loadingKey === 'approved' || !roomName}>
              {UI.functions.callBtn}
            </button>
          </form>
          {loadingKey === 'approved' && <Loader />}
          {approvedRes && (
            <>
              <div className="stat-card" style={{ marginTop: 12 }}>
                <div className="stat-label">{roomName}</div>
                <div className="stat-value">{formatNumber(approvedRes.value)}</div>
              </div>
              <ExecutionResult result={approvedRes} />
            </>
          )}
        </div>

        <div className="card">
          <h2 className="card-title">{UI.functions.activeTitle}</h2>
          <p className="card-subtitle">{UI.functions.activeDesc}</p>
          <form onSubmit={callActive}>
            <div className="field" style={{ marginBottom: 12 }}>
              <label>{UI.functions.roleLabel}</label>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {(lookups?.roles || ['Admin', 'Visitor']).map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" disabled={loadingKey === 'active'}>
              {UI.functions.callBtn}
            </button>
          </form>
          {loadingKey === 'active' && <Loader />}
          {activeRes && (
            <>
              <div className="stat-card" style={{ marginTop: 12 }}>
                <div className="stat-label">{role}</div>
                <div className="stat-value">{formatNumber(activeRes.value)}</div>
              </div>
              <ExecutionResult result={activeRes} />
            </>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">{UI.functions.afterAvgTitle}</h2>
        <p className="card-subtitle">{UI.functions.afterAvgDesc}</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={callAfterAvg}
          disabled={loadingKey === 'afterAvg'}
        >
          {UI.functions.callBtn}
        </button>

        {loadingKey === 'afterAvg' && <Loader />}

        {afterAvgRes && (
          <>
            <ExecutionResult result={afterAvgRes} />
            <div style={{ marginTop: 12 }}>
              <DataTable
                columns={['eventId', 'doorId', 'eventType', 'eventTime']}
                rows={afterAvgRes.rows}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
