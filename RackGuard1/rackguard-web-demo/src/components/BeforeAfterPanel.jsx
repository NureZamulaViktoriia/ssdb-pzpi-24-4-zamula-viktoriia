import React from 'react';
import { UI } from '../ui/strings.js';
import DataTable from './DataTable.jsx';

export default function BeforeAfterPanel({ title, columns, beforeRows, afterRows }) {
  if (!beforeRows && !afterRows) return null;

  return (
    <div style={{ marginTop: 12 }}>
      {title && <div style={{ fontWeight: 600, marginBottom: 6 }}>{title}</div>}
      <div className="before-after">
        <div className="before-after-col">
          <h4>{UI.result.beforeTitle}</h4>
          <DataTable columns={columns} rows={beforeRows || []} />
        </div>
        <div className="before-after-col">
          <h4>{UI.result.afterTitle}</h4>
          <DataTable columns={columns} rows={afterRows || []} />
        </div>
      </div>
    </div>
  );
}
