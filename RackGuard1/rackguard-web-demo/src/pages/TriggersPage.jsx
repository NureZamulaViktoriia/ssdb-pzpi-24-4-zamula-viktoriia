import React, { useCallback, useEffect, useState } from 'react';
import { demoApi } from '../api/demoApi.js';
import ExecutionResult from '../components/ExecutionResult.jsx';
import BeforeAfterPanel from '../components/BeforeAfterPanel.jsx';
import Loader from '../components/Loader.jsx';
import { UI } from '../ui/strings.js';
import { formatNumber, getNextTargetDayWindow, toApiLocalDateTime } from '../ui/format.js';

export default function TriggersPage({ showError, showToast }) {
  const [lookups, setLookups] = useState(null);
  const [requests, setRequests] = useState([]);

  // Card 1: trg_AuditRequestStatus
  const [auditReqId, setAuditReqId] = useState('');
  const [auditStatus, setAuditStatus] = useState('Approved');
  const [auditState, setAuditState] = useState({});

  // Card 2: trg_AppendRoomWarningOnTamper
  const [tamperDoorId, setTamperDoorId] = useState('');
  const [tamperState, setTamperState] = useState({});

  // Card 3: trg_PreventWeekendRequests
  const sunday = getNextTargetDayWindow(true);
  const [wkUserId, setWkUserId] = useState('');
  const [wkRoomId, setWkRoomId] = useState('');
  const [wkStart, setWkStart] = useState(sunday.start);
  const [wkEnd, setWkEnd] = useState(sunday.end);
  const [wkState, setWkState] = useState({});

  // Card 4: trg_PreventLastAdminDelete
  const [delUserId, setDelUserId] = useState('');
  const [delState, setDelState] = useState({});

  const loadContext = useCallback(async () => {
    try {
      const [lk, reqPage] = await Promise.all([
        demoApi.getLookups(),
        demoApi.getTable('access_requests', { page: 0, size: 50, sortBy: 'requestId', sortDir: 'desc' }),
      ]);
      setLookups(lk);
      const reqItems = reqPage.items || [];
      setRequests(reqItems);

      if (reqItems.length > 0) {
        setAuditReqId((prev) => prev || String(reqItems[0].requestId));
      }
      if (lk.doors.length > 0) {
        setTamperDoorId((prev) => prev || String(lk.doors[0].doorId));
      }
      if (lk.users.length > 0) {
        setWkUserId((prev) => prev || String(lk.users[0].userId));
        const admin = lk.users.find((u) => u.role === 'Admin') || lk.users[0];
        setDelUserId((prev) => prev || String(admin.userId));
      }
      if (lk.rooms.length > 0) {
        setWkRoomId((prev) => prev || String(lk.rooms[0].roomId));
      }
    } catch (err) {
      showError(err);
    }
  }, [showError]);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  const selectedAuditReq = requests.find((r) => String(r.requestId) === String(auditReqId));
  const auditRoomHasDoor = selectedAuditReq
    ? (lookups?.doors || []).some((d) => d.roomId === selectedAuditReq.roomId)
    : true;

  const selectedTamperDoor = (lookups?.doors || []).find((d) => String(d.doorId) === String(tamperDoorId));
  const selectedTamperRoom = selectedTamperDoor
    ? (lookups?.rooms || []).find((r) => r.roomId === selectedTamperDoor.roomId)
    : null;

  const adminsCount = (lookups?.users || []).filter((u) => u.role === 'Admin').length;

  const runAuditTrigger = async () => {
    setAuditState({ loading: true });
    try {
      const beforeEvents = (await demoApi.getTable('door_events', { page: 0, size: 8, sortBy: 'eventId', sortDir: 'desc' })).items;
      let result = null;
      let error = null;
      try {
        result = await demoApi.updateRequestStatus(Number(auditReqId), auditStatus);
      } catch (err) {
        error = err;
        showError(err);
      }
      const afterEvents = (await demoApi.getTable('door_events', { page: 0, size: 8, sortBy: 'eventId', sortDir: 'desc' })).items;
      setAuditState({ loading: false, result, error, beforeEvents, afterEvents });
      if (!error) showToast(UI.triggers.successToast);
      await loadContext();
    } catch (err) {
      setAuditState({ loading: false });
      showError(err);
    }
  };

  const runTamperTrigger = async () => {
    setTamperState({ loading: true });
    try {
      const [beforeRooms, beforeEvents] = await Promise.all([
        demoApi.getTable('rooms', { page: 0, size: 15, sortBy: 'roomId', sortDir: 'asc' }),
        demoApi.getTable('door_events', { page: 0, size: 6, sortBy: 'eventId', sortDir: 'desc' }),
      ]);
      let result = null;
      let error = null;
      try {
        result = await demoApi.safeInsertDoorEvent({ doorId: Number(tamperDoorId), eventType: 'Tamper' });
      } catch (err) {
        error = err;
        showError(err);
      }
      const [afterRooms, afterEvents] = await Promise.all([
        demoApi.getTable('rooms', { page: 0, size: 15, sortBy: 'roomId', sortDir: 'asc' }),
        demoApi.getTable('door_events', { page: 0, size: 6, sortBy: 'eventId', sortDir: 'desc' }),
      ]);
      setTamperState({
        loading: false,
        result,
        error,
        beforeRooms: beforeRooms.items,
        afterRooms: afterRooms.items,
        beforeEvents: beforeEvents.items,
        afterEvents: afterEvents.items,
      });
      if (!error) showToast(UI.triggers.successToast);
      await loadContext();
    } catch (err) {
      setTamperState({ loading: false });
      showError(err);
    }
  };

  const runWeekendTrigger = async () => {
    setWkState({ loading: true });
    try {
      const beforeReqs = (await demoApi.getTable('access_requests', { page: 0, size: 8, sortBy: 'requestId', sortDir: 'desc' })).items;
      let result = null;
      let error = null;
      try {
        result = await demoApi.insertAccessRequest({
          userId: Number(wkUserId),
          roomId: Number(wkRoomId),
          purpose: 'Демо-перевірка тригера вихідного дня',
          startTime: toApiLocalDateTime(wkStart),
          endTime: toApiLocalDateTime(wkEnd),
        });
      } catch (err) {
        error = err;
        showError(err);
      }
      const afterReqs = (await demoApi.getTable('access_requests', { page: 0, size: 8, sortBy: 'requestId', sortDir: 'desc' })).items;
      setWkState({ loading: false, result, error, beforeReqs, afterReqs });
      if (!error) showToast(UI.triggers.successToast);
      await loadContext();
    } catch (err) {
      setWkState({ loading: false });
      showError(err);
    }
  };

  const runDeleteUserTrigger = async () => {
    setDelState({ loading: true });
    try {
      const beforeUsers = (await demoApi.getTable('users', { page: 0, size: 20, sortBy: 'userId', sortDir: 'asc' })).items;
      let result = null;
      let error = null;
      try {
        result = await demoApi.deleteUser(Number(delUserId));
      } catch (err) {
        error = err;
        showError(err);
      }
      const afterUsers = (await demoApi.getTable('users', { page: 0, size: 20, sortBy: 'userId', sortDir: 'asc' })).items;
      setDelState({ loading: false, result, error, beforeUsers, afterUsers });
      if (!error) {
        showToast(UI.triggers.successToast);
        setDelUserId('');
      }
      await loadContext();
    } catch (err) {
      setDelState({ loading: false });
      showError(err);
    }
  };

  const handleCreateTempVisitor = async () => {
    setDelState((s) => ({ ...s, loading: true }));
    try {
      const suffix = Date.now().toString().slice(-5);
      const created = await demoApi.createUser({
        name: `Тестовий відвідувач ${suffix}`,
        email: `demo.visitor.${suffix}@rackguard.local`,
        role: 'Visitor',
        language: 'uk',
        password: `DemoPass#${suffix}`,
      });
      await loadContext();
      setDelUserId(String(created.userId));
      showToast(UI.triggers.tempVisitorCreated);
    } catch (err) {
      showError(err);
    } finally {
      setDelState((s) => ({ ...s, loading: false }));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{UI.triggers.title}</h1>
          <p className="page-desc">{UI.triggers.desc}</p>
        </div>
        <button type="button" className="btn" onClick={loadContext}>
          {UI.app.refresh}
        </button>
      </div>

      {/* 1. trg_AuditRequestStatus */}
      <div className="card">
        <h2 className="card-title">{UI.triggers.auditTitle}</h2>
        <p className="card-subtitle">{UI.triggers.auditDesc}</p>
        {!auditRoomHasDoor && <div className="note-box">{UI.triggers.noDoorWarning}</div>}
        <div className="form-grid">
          <div className="field">
            <label>{UI.triggers.requestLabel}</label>
            <select value={auditReqId} onChange={(e) => setAuditReqId(e.target.value)}>
              {requests.map((r) => (
                <option key={r.requestId} value={r.requestId}>
                  #{r.requestId} — Room #{r.roomId} — {r.status} ({r.purpose})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>{UI.triggers.newStatusLabel}</label>
            <select value={auditStatus} onChange={(e) => setAuditStatus(e.target.value)}>
              {(lookups?.statuses || ['Created', 'Approved', 'Rejected']).map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={auditState.loading || !auditReqId}
          onClick={runAuditTrigger}
        >
          {UI.triggers.runAudit}
        </button>
        {auditState.loading && <Loader />}
        <ExecutionResult result={auditState.result} error={auditState.error} />
        <BeforeAfterPanel
          title={UI.data.tables.door_events}
          columns={['eventId', 'doorId', 'requestId', 'eventType', 'eventTime', 'note']}
          beforeRows={auditState.beforeEvents}
          afterRows={auditState.afterEvents}
        />
      </div>

      {/* 2. trg_AppendRoomWarningOnTamper */}
      <div className="card">
        <h2 className="card-title">{UI.triggers.tamperTitle}</h2>
        <p className="card-subtitle">{UI.triggers.tamperDesc}</p>
        {selectedTamperRoom && (
          <div className="note-box">
            {UI.triggers.currentRoomDesc} ({selectedTamperRoom.name}):{' '}
            <strong>{selectedTamperRoom.description || UI.app.nullValue}</strong>
            {selectedTamperRoom.description?.includes('[ВТРУЧАННЯ]') && (
              <div style={{ marginTop: 4 }}>{UI.triggers.alreadyMarked}</div>
            )}
          </div>
        )}
        <div className="form-grid">
          <div className="field">
            <label>{UI.triggers.doorLabel}</label>
            <select value={tamperDoorId} onChange={(e) => setTamperDoorId(e.target.value)}>
              {(lookups?.doors || []).map((d) => (
                <option key={d.doorId} value={d.doorId}>
                  #{d.doorId} — {d.name} ({d.roomName})
                </option>
              ))}
            </select>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={tamperState.loading || !tamperDoorId}
          onClick={runTamperTrigger}
        >
          {UI.triggers.runTamper}
        </button>
        {tamperState.loading && <Loader />}
        <ExecutionResult result={tamperState.result} error={tamperState.error} />
        <BeforeAfterPanel
          title={UI.data.tables.rooms}
          columns={['roomId', 'name', 'description']}
          beforeRows={tamperState.beforeRooms}
          afterRows={tamperState.afterRooms}
        />
        <BeforeAfterPanel
          title={UI.data.tables.door_events}
          columns={['eventId', 'doorId', 'eventType', 'eventTime', 'note']}
          beforeRows={tamperState.beforeEvents}
          afterRows={tamperState.afterEvents}
        />
      </div>

      {/* 3. trg_PreventWeekendRequests */}
      <div className="card">
        <h2 className="card-title">{UI.triggers.weekendTitle}</h2>
        <p className="card-subtitle">{UI.triggers.weekendDesc}</p>
        <div className="form-grid">
          <div className="field">
            <label>{UI.triggers.userLabel}</label>
            <select value={wkUserId} onChange={(e) => setWkUserId(e.target.value)}>
              {(lookups?.users || []).map((u) => (
                <option key={u.userId} value={u.userId}>
                  #{u.userId} — {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>{UI.triggers.roomLabel}</label>
            <select value={wkRoomId} onChange={(e) => setWkRoomId(e.target.value)}>
              {(lookups?.rooms || []).map((r) => (
                <option key={r.roomId} value={r.roomId}>
                  #{r.roomId} — {r.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>{UI.triggers.weekendDateLabel}</label>
            <input
              type="datetime-local"
              value={wkStart}
              onChange={(e) => {
                const val = e.target.value;
                setWkStart(val);
                if (val) {
                  const d = new Date(val);
                  if (!Number.isNaN(d.getTime())) {
                    const end = new Date(d.getTime() + 2 * 60 * 60 * 1000);
                    const pad = (n) => String(n).padStart(2, '0');
                    setWkEnd(`${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}T${pad(end.getHours())}:${pad(end.getMinutes())}`);
                  }
                }
              }}
            />
          </div>
        </div>
        <button
          type="button"
          className="btn btn-danger"
          disabled={wkState.loading || !wkUserId || !wkRoomId}
          onClick={runWeekendTrigger}
        >
          {UI.triggers.runWeekend}
        </button>
        {wkState.loading && <Loader />}
        <ExecutionResult result={wkState.result} error={wkState.error} />
        <BeforeAfterPanel
          title={UI.data.tables.access_requests}
          columns={['requestId', 'userId', 'roomId', 'purpose', 'startTime', 'status']}
          beforeRows={wkState.beforeReqs}
          afterRows={wkState.afterReqs}
        />
      </div>

      {/* 4. trg_PreventLastAdminDelete */}
      <div className="card">
        <h2 className="card-title">{UI.triggers.lastAdminTitle}</h2>
        <p className="card-subtitle">{UI.triggers.lastAdminDesc}</p>
        <div className="note-box">
          {UI.triggers.activeAdminsCount}: <strong>{formatNumber(adminsCount)}</strong>
        </div>
        <div className="form-grid">
          <div className="field">
            <label>{UI.triggers.deleteUserLabel}</label>
            <select value={delUserId} onChange={(e) => setDelUserId(e.target.value)}>
              {(lookups?.users || []).map((u) => (
                <option key={u.userId} value={u.userId}>
                  #{u.userId} — {u.name} ({u.role}, {u.email})
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-danger"
            disabled={delState.loading || !delUserId}
            onClick={runDeleteUserTrigger}
          >
            {UI.triggers.runDeleteUser}
          </button>
          <button
            type="button"
            className="btn"
            disabled={delState.loading}
            onClick={handleCreateTempVisitor}
          >
            {UI.triggers.createTempVisitor}
          </button>
        </div>
        {delState.loading && <Loader />}
        <ExecutionResult result={delState.result} error={delState.error} />
        <BeforeAfterPanel
          title={UI.data.tables.users}
          columns={['userId', 'name', 'email', 'role', 'isActive']}
          beforeRows={delState.beforeUsers}
          afterRows={delState.afterUsers}
        />
      </div>
    </div>
  );
}
