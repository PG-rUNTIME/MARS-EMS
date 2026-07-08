import { Claim, ClaimsOfficer, Member, InternalNotification, ClaimWithDispatcher, Nh263SubmitResult } from '../types';

const API_URL = '/api';

/** Parse JSON; on invalid/expired token, clear session (e.g. old Node JWT after moving to Django). */
async function jsonOrThrow<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!res.ok) {
    let errKey = '';
    try {
      const j = JSON.parse(text) as { error?: string; detail?: string };
      errKey = j.error || j.detail || '';
    } catch {
      /* use raw text below */
    }
    const authLost =
      res.status === 401 ||
      (res.status === 403 && (errKey === 'Forbidden' || errKey === 'Unauthorized'));
    if (authLost && localStorage.getItem('mars_token')) {
      localStorage.removeItem('mars_token');
      localStorage.removeItem('mars_user');
      window.location.reload();
      return new Promise(() => {});
    }
    throw new Error(errKey || text || `Request failed (${res.status})`);
  }
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

const getAuthHeader = () => {
  const token = localStorage.getItem('mars_token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export const api = {
  // Auth
  async login(email: string, password: string) {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) throw new Error('Invalid credentials');
    const data = await res.json();
    localStorage.setItem('mars_token', data.token);
    localStorage.setItem('mars_user', JSON.stringify(data.user));
    return data;
  },

  logout() {
    localStorage.removeItem('mars_token');
    localStorage.removeItem('mars_user');
  },

  getCurrentUser() {
    const raw = localStorage.getItem('mars_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      localStorage.removeItem('mars_user');
      localStorage.removeItem('mars_token');
      return null;
    }
  },

  // Users
  async getUsers(): Promise<ClaimsOfficer[]> {
    const res = await fetch(`${API_URL}/users`, {
      headers: getAuthHeader()
    });
    return jsonOrThrow(res);
  },

  async createUser(user: any) {
    const res = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    });
    return res.json();
  },

  async deleteUser(id: string) {
    const res = await fetch(`${API_URL}/users/${id}`, {
      method: 'DELETE',
      headers: getAuthHeader()
    });
    return res.json();
  },

  async updateProfile(data: { displayName: string; password?: string; signature?: string; avatar?: string }) {
    const res = await fetch(`${API_URL}/users/profile`, {
      method: 'PATCH',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to update profile');
    }
    const updatedUser = await res.json();
    localStorage.setItem('mars_user', JSON.stringify(updatedUser));
    return updatedUser;
  },

  // Claims
  async getClaims(): Promise<Claim[]> {
    const res = await fetch(`${API_URL}/claims`, {
      headers: getAuthHeader()
    });
    return jsonOrThrow(res);
  },

  async getClaim(id: string): Promise<Claim> {
    const res = await fetch(`${API_URL}/claims/${id}`, {
      headers: getAuthHeader()
    });
    return jsonOrThrow(res);
  },

  async getDispatcherClaimDetail(id: string): Promise<ClaimWithDispatcher> {
    const res = await fetch(`${API_URL}/integrations/dispatcher/claims/${id}`, {
      headers: getAuthHeader()
    });
    return jsonOrThrow(res);
  },

  async nh263MemberLookup(body: {
    memberNumber: string;
    memberSuffix?: string;
    fundCode?: string;
    lookupBy?: string;
  }) {
    const res = await fetch(`${API_URL}/nh263/members/lookup`, {
      method: 'POST',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return jsonOrThrow(res);
  },

  async nh263SubmitWithLookup(body: {
    memberNumber: string;
    memberSuffix?: string;
    fundCode?: string;
    claim: Record<string, unknown>;
  }): Promise<Nh263SubmitResult> {
    const res = await fetch(`${API_URL}/nh263/claims/process-with-lookup`, {
      method: 'POST',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return jsonOrThrow(res);
  },

  async createClaim(claim: any) {
    const res = await fetch(`${API_URL}/claims`, {
      method: 'POST',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(claim)
    });
    return res.json();
  },

  async updateClaim(id: string, updates: any) {
    const res = await fetch(`${API_URL}/claims/${id}`, {
      method: 'PATCH',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    return res.json();
  },

  // Members
  async getMembers(): Promise<Member[]> {
    const res = await fetch(`${API_URL}/members`, {
      headers: getAuthHeader()
    });
    return jsonOrThrow(res);
  },

  async verifyMember(medicalAidNumber: string, suffix: string, patientName: string) {
    const params = new URLSearchParams({ medicalAidNumber, suffix, patientName });
    const res = await fetch(`${API_URL}/members/verify?${params}`, {
      headers: getAuthHeader()
    });
    return res.json();
  },

  // Notifications
  async getNotifications(): Promise<InternalNotification[]> {
    const res = await fetch(`${API_URL}/notifications`, {
      headers: getAuthHeader()
    });
    return jsonOrThrow(res);
  },

  async updateNotification(id: string, status: string) {
    const res = await fetch(`${API_URL}/notifications/${id}`, {
      method: 'PATCH',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    return res.json();
  },

  async simulateNotification() {
    const res = await fetch(`${API_URL}/notifications/simulate`, {
      method: 'POST',
      headers: getAuthHeader()
    });
    return res.json();
  },

  // Settings
  async getSettings() {
    const res = await fetch(`${API_URL}/settings`, {
      headers: getAuthHeader()
    });
    return jsonOrThrow(res);
  },

  async updateSettings(key: string, value: any) {
    const res = await fetch(`${API_URL}/settings/${key}`, {
      method: 'PATCH',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ value })
    });
    return res.json();
  },

  // Tariffs
  async getTariffs() {
    const res = await fetch(`${API_URL}/tariffs`, {
      headers: getAuthHeader()
    });
    return jsonOrThrow(res);
  },

  async getTariff(code: string) {
    const res = await fetch(`${API_URL}/tariffs/${code}`, {
      headers: getAuthHeader()
    });
    if (!res.ok) return null;
    return res.json();
  },

  async saveTariff(tariff: any) {
    const res = await fetch(`${API_URL}/tariffs`, {
      method: 'POST',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(tariff)
    });
    return res.json();
  },

  async deleteTariff(code: string) {
    const res = await fetch(`${API_URL}/tariffs/${code}`, {
      method: 'DELETE',
      headers: getAuthHeader()
    });
    return res.json();
  },

  // Audit Logs
  async getAuditLogs() {
    const res = await fetch(`${API_URL}/audit-logs`, {
      headers: getAuthHeader()
    });
    return jsonOrThrow(res);
  },

  async logAction(action: string, details: any) {
    const res = await fetch(`${API_URL}/audit-logs`, {
      method: 'POST',
      headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, details })
    });
    return res.json();
  }
};
