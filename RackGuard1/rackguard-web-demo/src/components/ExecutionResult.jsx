import React from 'react';
import { UI } from '../ui/strings.js';
import { detectHandledInProcedure, formatNumber } from '../ui/format.js';

export default function ExecutionResult({ result, error }) {
  if (!result && !error) return null;

  if (error) {
    const sourceLabel = UI.modal.sources[error.source] || error.source || '';
    return (
      <div className="result-box is-error">
        <div className="result-header">
          <strong>{UI.result.title}</strong>
          <span className="badge badge-err">{UI.result.badgeError}</span>
        </div>
        <div className="result-meta">
          <span>
            {UI.modal.httpStatus}: <strong>{error.status}</strong>
          </span>
          <span>
            {UI.modal.code}: <strong>{error.code}</strong>
          </span>
          {sourceLabel && (
            <span>
              {UI.modal.source}: <strong>{sourceLabel}</strong>
            </span>
          )}
        </div>
        <div>
          <strong>{error.message}</strong>
        </div>
        {error.messages && error.messages.length > 1 && (
          <ul className="msg-list">
            {error.messages.map((m, idx) => (
              <li key={idx}>{m}</li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const handledInProc = detectHandledInProcedure(result);
  const noChange = !handledInProc && typeof result.rowsAffected === 'number' && result.rowsAffected === 0 && (result.messages || []).length === 0;
  const boxClass = handledInProc ? 'is-handled' : 'is-ok';

  return (
    <div className={`result-box ${boxClass}`}>
      <div className="result-header">
        <strong>{UI.result.title}</strong>
        <div className="btn-row">
          {handledInProc ? (
            <span className="badge badge-warn">{UI.result.badgeHandled}</span>
          ) : noChange ? (
            <span className="badge badge-info">{UI.result.badgeNoChange}</span>
          ) : (
            <span className="badge badge-ok">{UI.result.badgeOk}</span>
          )}
        </div>
      </div>

      <div className="result-meta">
        {result.object && (
          <span>
            {UI.result.object}: <span className="code-inline">{result.object}</span>
          </span>
        )}
        {typeof result.rowsAffected === 'number' && (
          <span>
            {UI.result.rowsAffected}: <strong>{formatNumber(result.rowsAffected)}</strong>
          </span>
        )}
        {typeof result.returnValue === 'number' && (
          <span>
            {UI.result.returnValue}: <strong>{formatNumber(result.returnValue)}</strong>
          </span>
        )}
      </div>

      <div>
        <div style={{ fontSize: 12, fontWeight: 600 }}>{UI.result.messagesTitle}:</div>
        {result.messages && result.messages.length > 0 ? (
          <ul className="msg-list">
            {result.messages.map((msg, idx) => (
              <li key={idx}>{msg}</li>
            ))}
          </ul>
        ) : (
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{UI.result.noMessages}</div>
        )}
      </div>
    </div>
  );
}
