import React, { useCallback, useEffect, useState } from 'react';
import { demoApi } from '../api/demoApi.js';
import ExecutionResult from '../components/ExecutionResult.jsx';
import BeforeAfterPanel from '../components/BeforeAfterPanel.jsx';
import Loader from '../components/Loader.jsx';
import { UI } from '../ui/strings.js';
import {
  detectHandledInProcedure,
  formatNumber,
  getNextTargetDayWindow,
  toApiLocalDateTime,
} from '../ui/format.js';

const PROC_KEYS = [
  'insertRoom',
  'insertAccessRequest',
  'toggleUserStatus',
  'clearDoorDevice',
  'safeInsertDoorEvent',
  'categorizeEvents',
  'deleteRejectedCursor',
  'fetchEverySecond',
];

export default function ProceduresPage({ showError, showToast }) {
  const [activeProc, setActiveProc] = useState('insertRoom');
  const [lookups, setLookups] = useState(null);
  const [allRequests, setAllRequests] = useState([]);
  const [loading, setLoading] = useState(false);

  const [execResult, setExecResult] = useState(null);
  const [execError, setExecError] = useState(null);
  const [snapshots, setSnapshots] = useState([]);
  const [roleCounterDiff, setRoleCounterDiff] = useState(null);

  // Form states for all 8 procedures
  const [roomName, setRoomName] = useState(UI.procedures.items.insertRoom.defaultName);
  const [roomDesc, setRoomDesc] = useState(UI.procedures.items.insertRoom.defaultDesc);

  const initWeekday = getNextTargetDayWindow(false);
  const [reqUserId, setReqUserId] = useState('');
  const [reqRoomId, setReqRoomId] = useState('');
  const [reqPurpose, setReqPurpose] = useState(UI.procedures.items.insertAccessRequest.defaultPurpose);
  const [reqStart, setReqStart] = useState(initWeekday.start);
  const [reqEnd, setReqEnd] = useState(initWeekday.end);

  const [toggleUserId, setToggleUserId] = useState('');
  const [toggleActive, setToggleActive] = useState('false');

  const [clearDoorId, setClearDoorId] = useState('');

  const [safeDoorId, setSafeDoorId] = useState('');
  const [safeEventType, setSafeEventType] = useState('DoorOpened');

  const [catDoorId, setCatDoorId] = useState('');

  const [delRoomId, setDelRoomId] = useState('');
  const [delK, setDelK] = useState('5');

  const [fetchDoorId, setFetchDoorId] = useState('');

  const loadLookups = useCallback(async () => {
    try {
      const [lk, reqs] = await Promise.all([
        demoApi.getLookups(),
        demoApi.getTable('access_requests', { page: 0, size: 100, sortBy: 'requestId', sortDir: 'desc' }),
      ]);
      setLookups(lk);
      setAllRequests(reqs.items || []);

      if (lk.users.length > 0) {
        const defaultVisitor = lk.users.find((u) => u.role === 'Visitor') || lk.users[0];
        setReqUserId((v) => v || String(defaultVisitor.userId));
        setToggleUserId((v) => v || String(defaultVisitor.userId));
      }
      if (lk.rooms.length > 0) {
        setReqRoomId((v) => v || String(lk.rooms[0].roomId));
        setDelRoomId((v) => v || String(lk.rooms[0].roomId));
      }
      if (lk.doors.length > 0) {
        const firstDoor = String(lk.doors[0].doorId);
        setClearDoorId((v) => v || firstDoor);
        setSafeDoorId((v) => v || firstDoor);
        setCatDoorId((v) => v || firstDoor);
        setFetchDoorId((v) => v || firstDoor);
      }
    } catch (err) {
      showError(err);
    }
  }, [showError]);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  const resetOutput = () => {
    setExecResult(null);
    setExecError(null);
    setSnapshots([]);
    setRoleCounterDiff(null);
  };

  const selectTab = (key) => {
    setActiveProc(key);
    resetOutput();
  };

  const runWithSnapshots = async (snapshotDefs, action, extraBefore, extraAfter) => {
    setLoading(true);
    resetOutput();
    try {
      const beforeData = await Promise.all(snapshotDefs.map((d) => d.fetch()));
      const extraBeforeVal = extraBefore ? await extraBefore() : null;

      let res = null;
      let caught = null;
      try {
        res = await action();
      } catch (err) {
        caught = err;
      }

      const afterData = await Promise.all(snapshotDefs.map((d) => d.fetch()));
      const extraAfterVal = extraAfter ? await extraAfter(extraBeforeVal) : null;

      setSnapshots(snapshotDefs.map((d, idx) => ({
        title: d.title,
        columns: d.columns,
        beforeRows: beforeData[idx],
        afterRows: afterData[idx],
      })));

      if (extraAfterVal) {
        setRoleCounterDiff(extraAfterVal);
      }

      if (caught) {
        setExecError(caught);
        showError(caught);
      } else {
        setExecResult(res);
        showToast(detectHandledInProcedure(res) ? UI.procedures.handledToast : UI.procedures.successToast);
      }
      await loadLookups();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleInsertRoom = (e) => {
    e.preventDefault();
    runWithSnapshots(
      [{
        title: UI.data.tables.rooms,
        columns: ['roomId', 'name', 'description'],
        fetch: async () => (await demoApi.getTable('rooms', { page: 0, size: 15, sortBy: 'roomId', sortDir: 'desc' })).items,
      }],
      () => demoApi.insertRoom({ name: roomName.trim(), description: roomDesc.trim() || null })
    );
  };

  const handleInsertAccessRequest = (e) => {
    e.preventDefault();
    runWithSnapshots(
      [{
        title: UI.data.tables.access_requests,
        columns: ['requestId', 'userId', 'roomId', 'purpose', 'startTime', 'endTime', 'status'],
        fetch: async () => (await demoApi.getTable('access_requests', { page: 0, size: 10, sortBy: 'requestId', sortDir: 'desc' })).items,
      }],
      () => demoApi.insertAccessRequest({
        userId: Number(reqUserId),
        roomId: Number(reqRoomId),
        purpose: reqPurpose.trim(),
        startTime: toApiLocalDateTime(reqStart),
        endTime: toApiLocalDateTime(reqEnd),
      })
    );
  };

  const handleToggleUserStatus = (e) => {
    e.preventDefault();
    const uid = Number(toggleUserId);
    const targetUser = lookups?.users.find((u) => u.userId === uid);
    const targetRole = targetUser?.role || 'Visitor';
    runWithSnapshots(
      [{
        title: UI.data.tables.users,
        columns: ['userId', 'name', 'email', 'role', 'isActive'],
        fetch: async () => (await demoApi.getTable('users', { page: 0, size: 20, sortBy: 'userId', sortDir: 'asc' })).items,
      }],
      () => demoApi.toggleUserStatus({ userId: uid, isActive: toggleActive === 'true' }),
      async () => (await demoApi.fnActiveUsersByRole(targetRole)).value,
      async (beforeVal) => ({
        role: targetRole,
        before: beforeVal,
        after: (await demoApi.fnActiveUsersByRole(targetRole)).value,
      })
    );
  };

  const handleClearDoorDevice = (e) => {
    e.preventDefault();
    runWithSnapshots(
      [{
        title: UI.data.tables.doors,
        columns: ['doorId', 'roomId', 'name', 'esp32DeviceId'],
        fetch: async () => (await demoApi.getTable('doors', { page: 0, size: 20, sortBy: 'doorId', sortDir: 'asc' })).items,
      }],
      () => demoApi.clearDoorDevice({ doorId: Number(clearDoorId) })
    );
  };

  const handleSafeInsertEvent = (e) => {
    e.preventDefault();
    runWithSnapshots(
      [
        {
          title: UI.data.tables.door_events,
          columns: ['eventId', 'doorId', 'eventType', 'eventTime', 'isAnomaly', 'note'],
          fetch: async () => (await demoApi.getTable('door_events', { page: 0, size: 8, sortBy: 'eventId', sortDir: 'desc' })).items,
        },
        {
          title: UI.data.tables.rooms,
          columns: ['roomId', 'name', 'description'],
          fetch: async () => (await demoApi.getTable('rooms', { page: 0, size: 15, sortBy: 'roomId', sortDir: 'asc' })).items,
        },
      ],
      () => demoApi.safeInsertDoorEvent({ doorId: Number(safeDoorId), eventType: safeEventType.trim() })
    );
  };

  const handleCategorizeEvents = (e) => {
    e.preventDefault();
    const dId = Number(catDoorId);
    runWithSnapshots(
      [{
        title: `${UI.data.tables.door_events} (DoorId = ${dId})`,
        columns: ['eventId', 'doorId', 'eventType', 'eventTime', 'note'],
        fetch: async () => {
          const res = await demoApi.getTable('door_events', { page: 0, size: 100, sortBy: 'eventTime', sortDir: 'asc' });
          return (res.items || []).filter((item) => item.doorId === dId);
        },
      }],
      () => demoApi.categorizeEventsByTime({ doorId: dId })
    );
  };

  const handleDeleteRejected = (e) => {
    e.preventDefault();
    const rId = Number(delRoomId);
    runWithSnapshots(
      [{
        title: `${UI.data.tables.access_requests} (RoomId = ${rId})`,
        columns: ['requestId', 'userId', 'roomId', 'purpose', 'status'],
        fetch: async () => {
          const res = await demoApi.getTable('access_requests', { page: 0, size: 100, sortBy: 'requestId', sortDir: 'desc' });
          return (res.items || []).filter((item) => item.roomId === rId);
        },
      }],
      () => demoApi.deleteRejectedRequestsCursor({ roomId: rId, k: Number(delK) })
    );
  };

  const handleSeedRejected = () => {
    const rId = Number(delRoomId);
    const defaultUserId = lookups?.users?.find((u) => u.role === 'Visitor')?.userId || lookups?.users?.[0]?.userId;
    if (!rId || !defaultUserId) return;
    runWithSnapshots(
      [{
        title: `${UI.data.tables.access_requests} (RoomId = ${rId})`,
        columns: ['requestId', 'userId', 'roomId', 'purpose', 'status'],
        fetch: async () => {
          const res = await demoApi.getTable('access_requests', { page: 0, size: 100, sortBy: 'requestId', sortDir: 'desc' });
          return (res.items || []).filter((item) => item.roomId === rId);
        },
      }],
      () => demoApi.seedRejectedRequest({ userId: defaultUserId, roomId: rId })
    );
  };

  const handleClearRejectedFkEvents = () => {
    const rId = Number(delRoomId);
    if (!rId) return;
    runWithSnapshots(
      [{
        title: UI.data.tables.door_events,
        columns: ['eventId', 'doorId', 'requestId', 'eventType', 'eventTime', 'note'],
        fetch: async () => (await demoApi.getTable('door_events', { page: 0, size: 10, sortBy: 'eventId', sortDir: 'desc' })).items,
      }],
      () => demoApi.clearEventsForRejectedRequests(rId)
    );
  };

  const handleFetchEverySecond = (e) => {
    e.preventDefault();
    const dId = Number(fetchDoorId);
    runWithSnapshots(
      [{
        title: `${UI.data.tables.door_events} (DoorId = ${dId})`,
        columns: ['eventId', 'doorId', 'eventType', 'eventTime', 'note'],
        fetch: async () => {
          const res = await demoApi.getTable('door_events', { page: 0, size: 100, sortBy: 'eventId', sortDir: 'asc' });
          return (res.items || []).filter((item) => item.doorId === dId);
        },
      }],
      () => demoApi.fetchEverySecondEvent({ doorId: dId })
    );
  };

  const rejectedInSelectedRoom = allRequests.filter(
    (r) => String(r.roomId) === String(delRoomId) && r.status === 'Rejected'
  ).length;

  const meta = UI.procedures.items[activeProc];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{UI.procedures.title}</h1>
          <p className="page-desc">{UI.procedures.desc}</p>
        </div>
        <button type="button" className="btn" onClick={loadLookups} disabled={loading}>
          {UI.app.refresh}
        </button>
      </div>

      <div className="tabs">
        {PROC_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            className={`tab-btn${activeProc === key ? ' active' : ''}`}
            onClick={() => selectTab(key)}
          >
            {UI.procedures.items[key].title}
          </button>
        ))}
      </div>

      <div className="card">
        <h2 className="card-title">{meta.title}</h2>
        <p className="card-subtitle">{meta.subtitle}</p>

        {activeProc === 'insertRoom' && (
          <form onSubmit={handleInsertRoom}>
            <div className="form-grid">
              <div className="field">
                <label>{meta.nameLabel}</label>
                <input required value={roomName} onChange={(e) => setRoomName(e.target.value)} />
              </div>
              <div className="field">
                <label>{meta.descLabel}</label>
                <input value={roomDesc} onChange={(e) => setRoomDesc(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>{UI.app.execute}</button>
          </form>
        )}

        {activeProc === 'insertAccessRequest' && (
          <form onSubmit={handleInsertAccessRequest}>
            {lookups && (
              <div className="note-box">
                {meta.dateFirstHint}: <strong>{lookups.dbDateFirst}</strong>
              </div>
            )}
            <div className="form-grid">
              <div className="field">
                <label>{meta.userIdLabel}</label>
                <input
                  type="number"
                  required
                  value={reqUserId}
                  onChange={(e) => setReqUserId(e.target.value)}
                  list="demo-users-list"
                />
                <datalist id="demo-users-list">
                  {(lookups?.users || []).map((u) => (
                    <option key={u.userId} value={u.userId}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </datalist>
              </div>
              <div className="field">
                <label>{meta.roomIdLabel}</label>
                <select value={reqRoomId} onChange={(e) => setReqRoomId(e.target.value)} required>
                  {(lookups?.rooms || []).map((r) => (
                    <option key={r.roomId} value={r.roomId}>
                      #{r.roomId} — {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>{meta.purposeLabel}</label>
                <input required value={reqPurpose} onChange={(e) => setReqPurpose(e.target.value)} />
              </div>
              <div className="field">
                <label>{meta.startLabel}</label>
                <input type="datetime-local" required value={reqStart} onChange={(e) => setReqStart(e.target.value)} />
              </div>
              <div className="field">
                <label>{meta.endLabel}</label>
                <input type="datetime-local" required value={reqEnd} onChange={(e) => setReqEnd(e.target.value)} />
              </div>
            </div>
            <div className="btn-row">
              <button type="submit" className="btn btn-primary" disabled={loading}>{UI.app.execute}</button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const w = getNextTargetDayWindow(false);
                  setReqStart(w.start);
                  setReqEnd(w.end);
                  if (lookups?.users?.length) setReqUserId(String(lookups.users[0].userId));
                }}
              >
                {meta.btnWeekday}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const w = getNextTargetDayWindow(true);
                  setReqStart(w.start);
                  setReqEnd(w.end);
                  if (lookups?.users?.length) setReqUserId(String(lookups.users[0].userId));
                }}
              >
                {meta.btnWeekend}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const w = getNextTargetDayWindow(false);
                  setReqStart(w.start);
                  setReqEnd(w.end);
                  setReqUserId('999999');
                }}
              >
                {meta.btnMissingUser}
              </button>
            </div>
          </form>
        )}

        {activeProc === 'toggleUserStatus' && (
          <form onSubmit={handleToggleUserStatus}>
            <div className="form-grid">
              <div className="field">
                <label>{meta.userLabel}</label>
                <select value={toggleUserId} onChange={(e) => setToggleUserId(e.target.value)} required>
                  {(lookups?.users || []).map((u) => (
                    <option key={u.userId} value={u.userId}>
                      #{u.userId} — {u.name} ({u.role}, {u.isActive ? UI.app.yes : UI.app.no})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>{meta.activeLabel}</label>
                <select value={toggleActive} onChange={(e) => setToggleActive(e.target.value)}>
                  <option value="true">{meta.activeTrue}</option>
                  <option value="false">{meta.activeFalse}</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>{UI.app.execute}</button>
          </form>
        )}

        {activeProc === 'clearDoorDevice' && (
          <form onSubmit={handleClearDoorDevice}>
            <div className="form-grid">
              <div className="field">
                <label>{meta.doorLabel}</label>
                <select value={clearDoorId} onChange={(e) => setClearDoorId(e.target.value)} required>
                  {(lookups?.doors || []).map((d) => (
                    <option key={d.doorId} value={d.doorId}>
                      #{d.doorId} — {d.name} ({d.roomName}, ESP32: {d.esp32DeviceId || UI.app.nullValue})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>{UI.app.execute}</button>
          </form>
        )}

        {activeProc === 'safeInsertDoorEvent' && (
          <form onSubmit={handleSafeInsertEvent}>
            <div className="form-grid">
              <div className="field">
                <label>{meta.doorIdLabel}</label>
                <input
                  type="number"
                  required
                  value={safeDoorId}
                  onChange={(e) => setSafeDoorId(e.target.value)}
                  list="demo-doors-list"
                />
                <datalist id="demo-doors-list">
                  {(lookups?.doors || []).map((d) => (
                    <option key={d.doorId} value={d.doorId}>
                      {d.name} ({d.roomName})
                    </option>
                  ))}
                </datalist>
              </div>
              <div className="field">
                <label>{meta.eventTypeLabel}</label>
                <select value={safeEventType} onChange={(e) => setSafeEventType(e.target.value)}>
                  {(lookups?.eventTypes || ['DoorOpened', 'Tamper']).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="btn-row">
              <button type="submit" className="btn btn-primary" disabled={loading}>{UI.app.execute}</button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  if (lookups?.doors?.length) setSafeDoorId(String(lookups.doors[0].doorId));
                  setSafeEventType('DoorOpened');
                }}
              >
                {meta.btnNormal}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  if (lookups?.doors?.length) setSafeDoorId(String(lookups.doors[0].doorId));
                  setSafeEventType('Tamper');
                }}
              >
                {meta.btnTamper}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setSafeDoorId('999999');
                  setSafeEventType('DoorOpened');
                }}
              >
                {meta.btnInvalidDoor}
              </button>
            </div>
          </form>
        )}

        {activeProc === 'categorizeEvents' && (
          <form onSubmit={handleCategorizeEvents}>
            <div className="form-grid">
              <div className="field">
                <label>{meta.doorLabel}</label>
                <select value={catDoorId} onChange={(e) => setCatDoorId(e.target.value)} required>
                  {(lookups?.doors || []).map((d) => (
                    <option key={d.doorId} value={d.doorId}>
                      #{d.doorId} — {d.name} ({d.roomName})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>{UI.app.execute}</button>
          </form>
        )}

        {activeProc === 'deleteRejectedCursor' && (
          <form onSubmit={handleDeleteRejected}>
            <div className="note-box">
              {meta.rejectedInfo}: <strong>{formatNumber(rejectedInSelectedRoom)}</strong>.{' '}
              {Number(delK) <= rejectedInSelectedRoom ? meta.hintKeep : meta.hintDelete}
            </div>
            <div className="form-grid">
              <div className="field">
                <label>{meta.roomLabel}</label>
                <select value={delRoomId} onChange={(e) => setDelRoomId(e.target.value)} required>
                  {(lookups?.rooms || []).map((r) => (
                    <option key={r.roomId} value={r.roomId}>
                      #{r.roomId} — {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>{meta.kLabel}</label>
                <input type="number" min="0" required value={delK} onChange={(e) => setDelK(e.target.value)} />
              </div>
            </div>
            <div className="btn-row">
              <button type="submit" className="btn btn-primary" disabled={loading}>{UI.app.execute}</button>
              <button type="button" className="btn" disabled={loading || !delRoomId} onClick={handleSeedRejected}>
                {meta.btnSeedRejected}
              </button>
              <button type="button" className="btn" disabled={loading || !delRoomId} onClick={handleClearRejectedFkEvents}>
                {meta.btnClearFkEvents}
              </button>
            </div>
          </form>
        )}

        {activeProc === 'fetchEverySecond' && (
          <form onSubmit={handleFetchEverySecond}>
            <div className="form-grid">
              <div className="field">
                <label>{meta.doorIdLabel}</label>
                <input
                  type="number"
                  required
                  value={fetchDoorId}
                  onChange={(e) => setFetchDoorId(e.target.value)}
                  list="demo-doors-list-2"
                />
                <datalist id="demo-doors-list-2">
                  {(lookups?.doors || []).map((d) => (
                    <option key={d.doorId} value={d.doorId}>
                      {d.name} ({d.roomName})
                    </option>
                  ))}
                </datalist>
              </div>
            </div>
            <div className="btn-row">
              <button type="submit" className="btn btn-primary" disabled={loading}>{UI.app.execute}</button>
              <button type="button" className="btn" onClick={() => setFetchDoorId('999999')}>
                {meta.btnMissingDoor}
              </button>
            </div>
          </form>
        )}

        {loading && <Loader />}

        {roleCounterDiff && (
          <div className="note-box" style={{ marginTop: 12 }}>
            {UI.procedures.items.toggleUserStatus.counterBefore} ({roleCounterDiff.role}):{' '}
            <strong>{formatNumber(roleCounterDiff.before)}</strong> →{' '}
            {UI.procedures.items.toggleUserStatus.counterAfter} ({roleCounterDiff.role}):{' '}
            <strong>{formatNumber(roleCounterDiff.after)}</strong>
          </div>
        )}

        <ExecutionResult result={execResult} error={execError} />

        {snapshots.map((snap, idx) => (
          <BeforeAfterPanel
            key={idx}
            title={snap.title}
            columns={snap.columns}
            beforeRows={snap.beforeRows}
            afterRows={snap.afterRows}
          />
        ))}
      </div>
    </div>
  );
}
