import { apiRequest } from './client.js';

export const demoApi = {
  login(email, password) {
    return apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      skipAuth: true,
    });
  },

  getOverview() {
    return apiRequest('/api/demo/overview');
  },

  getLookups() {
    return apiRequest('/api/demo/lookups');
  },

  getTable(table, { page = 0, size = 10, sortBy = '', sortDir = '' } = {}) {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (sortBy) params.set('sortBy', sortBy);
    if (sortDir) params.set('sortDir', sortDir);
    return apiRequest(`/api/demo/tables/${encodeURIComponent(table)}?${params}`);
  },

  getRelated({ page = 0, size = 10, sortBy = '', sortDir = '' } = {}) {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (sortBy) params.set('sortBy', sortBy);
    if (sortDir) params.set('sortDir', sortDir);
    return apiRequest(`/api/demo/related?${params}`);
  },

  // Procedures (all 8)
  insertRoom(body) {
    return apiRequest('/api/demo/procedures/insert-room', { method: 'POST', body });
  },

  insertAccessRequest(body) {
    return apiRequest('/api/demo/procedures/insert-access-request', { method: 'POST', body });
  },

  toggleUserStatus(body) {
    return apiRequest('/api/demo/procedures/toggle-user-status', { method: 'POST', body });
  },

  clearDoorDevice(body) {
    return apiRequest('/api/demo/procedures/clear-door-device', { method: 'POST', body });
  },

  safeInsertDoorEvent(body) {
    return apiRequest('/api/demo/procedures/safe-insert-door-event', { method: 'POST', body });
  },

  categorizeEventsByTime(body) {
    return apiRequest('/api/demo/procedures/categorize-events-by-time', { method: 'POST', body });
  },

  deleteRejectedRequestsCursor(body) {
    return apiRequest('/api/demo/procedures/delete-rejected-requests-cursor', { method: 'POST', body });
  },

  seedRejectedRequest(body) {
    return apiRequest('/api/demo/procedures/rejected-request-seed', { method: 'POST', body });
  },

  clearEventsForRejectedRequests(roomId) {
    return apiRequest(`/api/demo/procedures/rejected-request-events/${roomId}`, { method: 'DELETE' });
  },

  fetchEverySecondEvent(body) {
    return apiRequest('/api/demo/procedures/fetch-every-second-event', { method: 'POST', body });
  },

  // Functions (all 3)
  fnApprovedByRoom(roomName) {
    const params = new URLSearchParams({ roomName });
    return apiRequest(`/api/demo/functions/approved-requests-by-room?${params}`);
  },

  fnActiveUsersByRole(role) {
    const params = new URLSearchParams({ role });
    return apiRequest(`/api/demo/functions/active-users-by-role?${params}`);
  },

  fnEventsAfterAverageTime() {
    return apiRequest('/api/demo/functions/events-after-average-time');
  },

  // Triggers (direct DML)
  updateRequestStatus(requestId, status) {
    return apiRequest(`/api/demo/triggers/requests/${requestId}/status`, {
      method: 'PUT',
      body: { status },
    });
  },

  deleteUser(userId) {
    return apiRequest(`/api/demo/triggers/users/${userId}`, {
      method: 'DELETE',
    });
  },

  // Existing admin endpoint to create a temporary non-admin user for repeatable delete demo
  createUser(body) {
    return apiRequest('/api/admin/users', { method: 'POST', body });
  },
};
