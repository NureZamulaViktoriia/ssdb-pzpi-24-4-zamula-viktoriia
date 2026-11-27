import { UI } from './strings.js';

const numberFmt = new Intl.NumberFormat('uk-UA');
const dateTimeFmt = new Intl.DateTimeFormat('uk-UA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return UI.app.nullValue;
  return numberFmt.format(Number(value));
}

export function formatDateTime(value) {
  if (!value) return UI.app.nullValue;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return dateTimeFmt.format(date);
}

export function formatCell(key, value) {
  if (value === null || value === undefined || value === '') return UI.app.nullValue;
  if (typeof value === 'boolean') return value ? UI.app.yes : UI.app.no;
  if (typeof value === 'string' && /(Time|At)$/i.test(key) && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return formatDateTime(value);
  }
  if (typeof value === 'number' && !/Id$/i.test(key)) {
    return formatNumber(value);
  }
  return String(value);
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function toLocalInputValue(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function toApiLocalDateTime(inputValue) {
  if (!inputValue) return '';
  return inputValue.length === 16 ? `${inputValue}:00` : inputValue;
}

// Wednesday (day=3) is always a weekday regardless of SQL Server @@DATEFIRST (1 or 7).
// Sunday (day=0) is always a weekend day (DATEPART(dw) is 1 when DATEFIRST=7, or 7 when DATEFIRST=1).
export function getNextTargetDayWindow(isWeekend) {
  const targetDay = isWeekend ? 0 : 3;
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0, 0, 0);
  let diff = (targetDay - base.getDay() + 7) % 7;
  if (diff === 0) diff = 7;
  base.setDate(base.getDate() + diff);
  const end = new Date(base.getTime() + 2 * 60 * 60 * 1000);
  return {
    start: toLocalInputValue(base),
    end: toLocalInputValue(end),
  };
}

export function detectHandledInProcedure(result) {
  if (!result || !result.ok) return false;
  const msgs = result.messages || [];
  if (msgs.length === 0) return false;
  const joined = msgs.join(' ').toLowerCase();
  if (result.object === 'sp_FetchEverySecondEvent') {
    return joined.includes('помилка') || joined.includes('відсутні') || joined.includes('error');
  }
  if (result.object === 'sp_SafeInsertDoorEvent') {
    return joined.includes('помилка') || joined.includes('деталі') || joined.includes('error') || result.rowsAffected === 0;
  }
  if (result.object === 'sp_DeleteRejectedRequests_Cursor') {
    return joined.includes('помилка') || joined.includes('error');
  }
  if (result.object === 'sp_InsertAccessRequest') {
    return result.rowsAffected === 0 && (joined.includes('не існує') || msgs.length > 0);
  }
  return false;
}
