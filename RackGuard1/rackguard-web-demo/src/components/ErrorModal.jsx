import React from 'react';
import { UI } from '../ui/strings.js';
import { formatDateTime } from '../ui/format.js';

export default function ErrorModal({ error, onClose }) {
  if (!error) return null;
  const sourceLabel = UI.modal.sources[error.source] || error.source || UI.modal.sources.db;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{UI.modal.errorTitle}</h3>
        </div>

        <div className="result-meta">
          <span>
            <strong>{UI.modal.httpStatus}:</strong> {error.status ?? 0}
          </span>
          <span>
            <strong>{UI.modal.code}:</strong> {error.code ?? '—'}
          </span>
          <span>
            <strong>{UI.modal.source}:</strong> {sourceLabel}
          </span>
          {error.timestamp && (
            <span>
              <strong>{UI.modal.timestamp}:</strong> {formatDateTime(error.timestamp)}
            </span>
          )}
        </div>

        <p style={{ margin: '8px 0 12px', fontWeight: 600 }}>{error.message}</p>

        {error.messages && error.messages.length > 1 && (
          <div>
            <strong>{UI.modal.details}:</strong>
            <ul className="msg-list">
              {error.messages.map((m, idx) => (
                <li key={idx}>{m}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="btn-row" style={{ justifyContent: 'flex-end', marginTop: 14 }}>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            {UI.app.close}
          </button>
        </div>
      </div>
    </div>
  );
}
