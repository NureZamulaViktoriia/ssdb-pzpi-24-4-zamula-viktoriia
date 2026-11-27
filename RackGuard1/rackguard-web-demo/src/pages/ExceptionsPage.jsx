import React, { useEffect, useState } from 'react';
import { demoApi } from '../api/demoApi.js';
import ExecutionResult from '../components/ExecutionResult.jsx';
import Loader from '../components/Loader.jsx';
import { UI } from '../ui/strings.js';
import { getNextTargetDayWindow, toApiLocalDateTime } from '../ui/format.js';

export default function ExceptionsPage({ showError, showToast }) {
  const [lookups, setLookups] = useState(null);
  const [adminUserId, setAdminUserId] = useState('');
  const [states, setStates] = useState({});

  useEffect(() => {
    demoApi.getLookups()
      .then((lk) => {
        setLookups(lk);
        const admin = lk.users.find((u) => u.role === 'Admin') || lk.users[0];
        if (admin) setAdminUserId(String(admin.userId));
      })
      .catch(showError);
  }, [showError]);

  const setCardState = (key, value) => {
    setStates((prev) => ({ ...prev, [key]: value }));
  };

  const runLastAdmin = async () => {
    if (!adminUserId) return;
    setCardState('lastAdmin', { loading: true });
    try {
      const res = await demoApi.deleteUser(Number(adminUserId));
      setCardState('lastAdmin', { loading: false, result: res });
      showToast(UI.triggers.successToast);
    } catch (err) {
      setCardState('lastAdmin', { loading: false, error: err });
      showError(err);
    }
  };

  const runWeekend = async () => {
    const userId = lookups?.users?.[0]?.userId;
    const roomId = lookups?.rooms?.[0]?.roomId;
    if (!userId || !roomId) return;
    const sunday = getNextTargetDayWindow(true);
    setCardState('weekend', { loading: true });
    try {
      const res = await demoApi.insertAccessRequest({
        userId,
        roomId,
        purpose: 'Перевірка винятку вихідного дня',
        startTime: toApiLocalDateTime(sunday.start),
        endTime: toApiLocalDateTime(sunday.end),
      });
      setCardState('weekend', { loading: false, result: res });
      showToast(UI.procedures.successToast);
    } catch (err) {
      setCardState('weekend', { loading: false, error: err });
      showError(err);
    }
  };

  const runFetchEmpty = async () => {
    setCardState('fetchEmpty', { loading: true });
    try {
      const res = await demoApi.fetchEverySecondEvent({ doorId: 999999 });
      setCardState('fetchEmpty', { loading: false, result: res });
      showToast(UI.procedures.handledToast);
    } catch (err) {
      setCardState('fetchEmpty', { loading: false, error: err });
      showError(err);
    }
  };

  const runSafeInsertInvalid = async () => {
    setCardState('safeInvalid', { loading: true });
    try {
      const res = await demoApi.safeInsertDoorEvent({ doorId: 999999, eventType: 'DoorOpened' });
      setCardState('safeInvalid', { loading: false, result: res });
      showToast(UI.procedures.handledToast);
    } catch (err) {
      setCardState('safeInvalid', { loading: false, error: err });
      showError(err);
    }
  };

  const admins = (lookups?.users || []).filter((u) => u.role === 'Admin');

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{UI.exceptions.title}</h1>
          <p className="page-desc">{UI.exceptions.desc}</p>
        </div>
      </div>

      <h2 className="card-title" style={{ marginBottom: 10 }}>{UI.exceptions.groupClient}</h2>
      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <h3 className="card-title">{UI.exceptions.lastAdminTitle}</h3>
          <p className="card-subtitle">{UI.exceptions.lastAdminDesc}</p>
          {admins.length > 1 && <div className="note-box">{UI.exceptions.lastAdminNeedSingle}</div>}
          <div className="field" style={{ marginBottom: 12 }}>
            <label>{UI.triggers.deleteUserLabel}</label>
            <select value={adminUserId} onChange={(e) => setAdminUserId(e.target.value)}>
              {admins.map((u) => (
                <option key={u.userId} value={u.userId}>
                  #{u.userId} — {u.name} ({u.email})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn btn-danger"
            disabled={states.lastAdmin?.loading || !adminUserId}
            onClick={runLastAdmin}
          >
            {UI.exceptions.runScenario}
          </button>
          {states.lastAdmin?.loading && <Loader />}
          <ExecutionResult result={states.lastAdmin?.result} error={states.lastAdmin?.error} />
        </div>

        <div className="card">
          <h3 className="card-title">{UI.exceptions.weekendTitle}</h3>
          <p className="card-subtitle">{UI.exceptions.weekendDesc}</p>
          <button
            type="button"
            className="btn btn-danger"
            disabled={states.weekend?.loading || !lookups}
            onClick={runWeekend}
          >
            {UI.exceptions.runScenario}
          </button>
          {states.weekend?.loading && <Loader />}
          <ExecutionResult result={states.weekend?.result} error={states.weekend?.error} />
        </div>
      </div>

      <h2 className="card-title" style={{ marginBottom: 10 }}>{UI.exceptions.groupInternal}</h2>
      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">{UI.exceptions.fetchCursorTitle}</h3>
          <p className="card-subtitle">{UI.exceptions.fetchCursorDesc}</p>
          <button
            type="button"
            className="btn btn-primary"
            disabled={states.fetchEmpty?.loading}
            onClick={runFetchEmpty}
          >
            {UI.exceptions.runScenario}
          </button>
          {states.fetchEmpty?.loading && <Loader />}
          <ExecutionResult result={states.fetchEmpty?.result} error={states.fetchEmpty?.error} />
        </div>

        <div className="card">
          <h3 className="card-title">{UI.exceptions.safeEventTitle}</h3>
          <p className="card-subtitle">{UI.exceptions.safeEventDesc}</p>
          <button
            type="button"
            className="btn btn-primary"
            disabled={states.safeInvalid?.loading}
            onClick={runSafeInsertInvalid}
          >
            {UI.exceptions.runScenario}
          </button>
          {states.safeInvalid?.loading && <Loader />}
          <ExecutionResult result={states.safeInvalid?.result} error={states.safeInvalid?.error} />
        </div>
      </div>
    </div>
  );
}
