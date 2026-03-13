import { projectId, publicAnonKey } from '/utils/supabase/info';
import { createClient } from '@supabase/supabase-js';

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-290e9736`;

export const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey
);

// Helper function to get auth header
export async function getAuthHeader() {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token ? `Bearer ${session.access_token}` : `Bearer ${publicAnonKey}`;
}

// Auth API
export const authAPI = {
  async signUp(email: string, password: string, name: string) {
    const response = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${publicAnonKey}`,
      },
      body: JSON.stringify({ email, password, name }),
    });
    return response.json();
  },

  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { data, error };
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    return { error };
  },

  async getSession() {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
  },

  async getCurrentUser() {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/auth/me`, {
      headers: { 'Authorization': authHeader },
    });
    return response.json();
  },

  async initAdmins() {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/auth/init-admins`, {
      method: 'POST',
      headers: { 'Authorization': authHeader },
    });
    return response.json();
  }
};

// Area API
export const areaAPI = {
  async getAll() {
    const response = await fetch(`${API_BASE}/areas`);
    return response.json();
  },

  async getOne(areaId: string) {
    const response = await fetch(`${API_BASE}/areas/${areaId}`);
    return response.json();
  },

  async create(data: { name: string; title: string; message: string }) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/areas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  async update(areaId: string, data: any) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/areas/${areaId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  async delete(areaId: string) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/areas/${areaId}`, {
      method: 'DELETE',
      headers: { 'Authorization': authHeader },
    });
    return response.json();
  },

  async enroll(areaId: string) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/areas/${areaId}/enroll`, {
      method: 'POST',
      headers: { 'Authorization': authHeader },
    });
    return response.json();
  },

  async checkEnrollment(areaId: string) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/areas/${areaId}/enrollment`, {
      headers: { 'Authorization': authHeader },
    });
    return response.json();
  },

  async getProgress(areaId: string) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/areas/${areaId}/progress`, {
      headers: { 'Authorization': authHeader },
    });
    return response.json();
  }
};

// Phase API
export const phaseAPI = {
  async getAll(areaId: string) {
    const response = await fetch(`${API_BASE}/areas/${areaId}/phases`);
    return response.json();
  },

  async create(areaId: string, data: any) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/areas/${areaId}/phases`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  async update(phaseId: string, data: any) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/phases/${phaseId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  async delete(phaseId: string) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/phases/${phaseId}`, {
      method: 'DELETE',
      headers: { 'Authorization': authHeader },
    });
    return response.json();
  }
};

// Level API
export const levelAPI = {
  async get(areaId: string) {
    const response = await fetch(`${API_BASE}/areas/${areaId}/levels`);
    return response.json();
  },

  async update(areaId: string, data: any) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/areas/${areaId}/levels`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  }
};

// Competency API
export const competencyAPI = {
  async getAll(areaId: string) {
    const response = await fetch(`${API_BASE}/areas/${areaId}/competencies`);
    return response.json();
  },

  async update(areaId: string, competencies: any[]) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/areas/${areaId}/competencies`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify({ competencies }),
    });
    return response.json();
  },

  async getProgress(areaId: string) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/areas/${areaId}/competency-progress`, {
      headers: { 'Authorization': authHeader },
    });
    return response.json();
  }
};

// Mission API
export const missionAPI = {
  async getAll(areaId: string) {
    const response = await fetch(`${API_BASE}/areas/${areaId}/missions`);
    return response.json();
  },

  async create(areaId: string, data: any) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/areas/${areaId}/missions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  async update(missionId: string, data: any) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/missions/${missionId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  async delete(missionId: string) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/missions/${missionId}`, {
      method: 'DELETE',
      headers: { 'Authorization': authHeader },
    });
    return response.json();
  }
};

// KPI API
export const kpiAPI = {
  async getAll(areaId: string) {
    const response = await fetch(`${API_BASE}/areas/${areaId}/kpis`);
    return response.json();
  },

  async update(areaId: string, kpis: any[]) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/areas/${areaId}/kpis`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify({ kpis }),
    });
    return response.json();
  }
};

// Progress API
export const progressAPI = {
  async submit(data: { areaId: string; missionId: string; points: number; description: string }) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/progress`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  async getPending() {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/submissions/pending`, {
      headers: { 'Authorization': authHeader },
    });
    return response.json();
  },

  async review(submissionId: string, status: 'approved' | 'rejected') {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/submissions/${submissionId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify({ status }),
    });
    return response.json();
  }
};

// Dashboard API
export const dashboardAPI = {
  async getStats() {
    const response = await fetch(`${API_BASE}/dashboard/stats`);
    return response.json();
  }
};

// User API
export const userAPI = {
  async updateRole(userId: string, role: string) {
    const authHeader = await getAuthHeader();
    const response = await fetch(`${API_BASE}/users/${userId}/role`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify({ role }),
    });
    return response.json();
  }
};
