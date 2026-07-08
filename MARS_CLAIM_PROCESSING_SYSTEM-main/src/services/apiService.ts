import { Claim, ClaimsOfficer } from '../types';

const API_BASE = '/api';

export const apiService = {
  // Users
  async getUsers(): Promise<ClaimsOfficer[]> {
    const res = await fetch(`${API_BASE}/users`);
    if (!res.ok) throw new Error('Failed to fetch users');
    return res.json();
  },

  async createUser(user: ClaimsOfficer & { password?: string }): Promise<ClaimsOfficer> {
    const res = await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user),
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to create user');
    }
    return res.json();
  },

  async deleteUser(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/users/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete user');
  },

  // Claims
  async getClaims(): Promise<Claim[]> {
    const res = await fetch(`${API_BASE}/claims`);
    if (!res.ok) throw new Error('Failed to fetch claims');
    return res.json();
  },

  async createClaim(claim: Claim): Promise<Claim> {
    const res = await fetch(`${API_BASE}/claims`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(claim),
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to create claim');
    }
    return res.json();
  },

  async updateClaim(id: string, data: Partial<Claim>): Promise<Claim> {
    const res = await fetch(`${API_BASE}/claims/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to update claim');
    }
    return res.json();
  }
};
