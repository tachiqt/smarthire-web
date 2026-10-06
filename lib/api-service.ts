import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import { toast } from 'sonner';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
/** Resume/PDS AI parsing often exceeds 30s */
const AI_REQUEST_TIMEOUT_MS = 180000;

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// --- Auto-logout timer management ---
let logoutTimer: ReturnType<typeof setTimeout> | null = null;
function setAutoLogout(token: string) {
  try {
    const { exp } = jwtDecode<{ exp: number }>(token);
    if (exp) {
      const msUntilExpiry = exp * 1000 - Date.now();
      if (logoutTimer) clearTimeout(logoutTimer);
      if (msUntilExpiry > 0) {
        logoutTimer = setTimeout(() => {
          authAPI.logout();
          // window.location.href = '/login?expired=1';
        }, msUntilExpiry);
      } else {
        // Token already expired
        authAPI.logout();
        // window.location.href = '/login?expired=1';
      }
    }
  } catch {
    // Invalid token, force logout
    authAPI.logout();
    // window.location.href = '/login?expired=1';
  }
}

// Add token to requests if it exists
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (API_URL.includes('ngrok-free.dev') || API_URL.includes('ngrok.io')) {
    config.headers['ngrok-skip-browser-warning'] = 'true';
  }
  return config;
});

// Add response interceptor to handle 401 Unauthorized and 429 rate limits
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 429) {
      const retryAfter = error.response.data?.retryAfterSeconds;
      const message =
        typeof retryAfter === 'number' && retryAfter > 0
          ? `Too many requests. Please wait ${retryAfter} seconds and try again.`
          : 'Too many requests. Please wait a moment and try again.';
      toast.error(message);
    }

    if (error.response && error.response.status === 401) {
      const url = String(error.config?.url || '');
      // Don't wipe the session on expected unauthenticated probes.
      if (!url.includes('/auth/login') && !url.includes('/auth/google')) {
        authAPI.logout();
      }
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  login: async (credentials: { email: string; password: string }) => {
    console.log({ credentials });

    const response = await api.post('/auth/login', {
      email: credentials.email,
      password: credentials.password
    });
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      document.cookie = `token=${encodeURIComponent(response.data.token)}; path=/; SameSite=Lax`;
      setAutoLogout(response.data.token);
    }
    return response.data;
  },

  googleLogin: async (credential: string, password?: string) => {
    const body: { credential: string; password?: string } = { credential };
    if (password) body.password = password;

    const maxAttempts = 3;
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const response = await api.post('/auth/google', body);
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
          localStorage.setItem('user', JSON.stringify(response.data.user));
          document.cookie = `token=${encodeURIComponent(response.data.token)}; path=/; SameSite=Lax`;
          setAutoLogout(response.data.token);
        }
        return response.data;
      } catch (error: any) {
        lastError = error;
        const status = error?.response?.status;
        // Cold-start race: API up before Firestore — brief retry helps.
        if (status === 503 && attempt < maxAttempts) {
          await new Promise(r => setTimeout(r, 800 * attempt));
          continue;
        }
        throw error;
      }
    }
    throw lastError;
  },

  register: async (userData: any) => {
    const response = await api.post('/auth/register', userData);
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      document.cookie = `token=${encodeURIComponent(response.data.token)}; path=/; SameSite=Lax`;
      setAutoLogout(response.data.token);
    }
    return response.data;
  },

  resendVerification: async (email: string) => {
    const response = await api.post('/auth/resend-verification', { email });
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    document.cookie = 'token=; path=/; Max-Age=0; SameSite=Lax';
    if (logoutTimer) {
      clearTimeout(logoutTimer);
      logoutTimer = null;
    }
    return Promise.resolve({ success: true, message: 'Logout successful' });
  },

  getCurrentUser: () => {
    if (typeof window === 'undefined') return null;
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  isAuthenticated: () => {
    const token = localStorage.getItem('token');
    if (!token) return false;
    try {
      const { exp } = jwtDecode<{ exp: number }>(token);
      if (exp && Date.now() >= exp * 1000) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        document.cookie = 'token=; path=/; Max-Age=0; SameSite=Lax';
        if (logoutTimer) {
          clearTimeout(logoutTimer);
          logoutTimer = null;
        }
        return false;
      }
      setAutoLogout(token); // Refresh auto-logout timer on check
      // Keep middleware cookie in sync for existing localStorage sessions
      document.cookie = `token=${encodeURIComponent(token)}; path=/; SameSite=Lax`;
      return true;
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      document.cookie = 'token=; path=/; Max-Age=0; SameSite=Lax';
      if (logoutTimer) {
        clearTimeout(logoutTimer);
        logoutTimer = null;
      }
      return false;
    }
  },

  getToken: () => {
    return localStorage.getItem('token');
  },

  forgotPassword: async (email: string) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (token: string, password: string) => {
    const response = await api.post('/auth/reset-password', {
      token,
      password
    });
    return response.data;
  }
};

// Job API calls
export const jobAPI = {
  createJob: async (jobData: any) => {
    const response = await api.post('/jobs', jobData);
    return response.data;
  },

  getJobs: async (params = {}) => {
    const response = await api.get('/jobs', { params });
    return response.data;
  },

  getAdminJobs: async (params = {}) => {
    const response = await api.get('/jobs/admin/all', { params });
    return response.data;
  },

  getEmployerJobs: async (params = {}) => {
    const token = authAPI.getToken();
    const response = await api.get('/jobs/employer/mine', {
      params,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getJobById: async (id: string) => {
    if (!id || !/^[a-fA-F0-9]{24}$/.test(id)) {
      throw new Error('Invalid job ID');
    }
    const response = await api.get(`/jobs/${id}`);
    return response.data;
  },

  updateJob: async (id: string, jobData: any) => {
    const response = await api.put(`/jobs/${id}`, jobData);
    return response.data;
  },

  updateJobStatus: async (id: string, status: string) => {
    const response = await api.patch(`/jobs/${id}/status`, { status });
    return response.data;
  },

  deleteJob: async (id: string) => {
    const response = await api.delete(`/jobs/${id}`);
    return response.data;
  },

  getFeaturedJobs: async () => {
    const response = await api.get('/jobs/featured/list');
    return response.data;
  },

  getGovernmentJobs: async () => {
    const response = await api.get('/jobs/government/list');
    return response.data;
  },

  // Job Recommendations API (supports refresh=true to bypass cache)
  getJobRecommendations: async (params = {}) => {
    const token = authAPI.getToken();
    const response = await api.get('/jobs/recommendations', {
      params,
      timeout: AI_REQUEST_TIMEOUT_MS,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  saveJob: async (jobId: string) => {
    const token = authAPI.getToken();
    const response = await api.post(
      `/jobs/${jobId}/save`,
      {},
      {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      }
    );
    return response.data;
  },

  unsaveJob: async (jobId: string) => {
    const token = authAPI.getToken();
    const response = await api.delete(`/jobs/${jobId}/save`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getSavedJobs: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/jobs/saved', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  }
};

// Career Path API calls
export const careerPathAPI = {
  getCareerPaths: async (params = {}) => {
    const token = authAPI.getToken();
    const response = await api.get('/career-paths', {
      params,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getCareerPathById: async (id: string) => {
    const token = authAPI.getToken();
    const response = await api.get(`/career-paths/${id}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  startCareerPath: async (careerPathId: string, pathPayload?: any) => {
    const token = authAPI.getToken();
    const response = await api.post(
      `/career-paths/${careerPathId}/start`,
      pathPayload ? { path: pathPayload } : {},
      {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      }
    );
    return response.data;
  },

  completeMilestone: async (milestoneId: string) => {
    const token = authAPI.getToken();
    const response = await api.post(
      `/career-paths/milestones/${milestoneId}/complete`,
      {},
      {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      }
    );
    return response.data;
  },

  getUserGoals: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/career-paths/goals', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  createGoal: async (goalData: any) => {
    const token = authAPI.getToken();
    const response = await api.post('/career-paths/goals', goalData, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  updateGoal: async (goalId: string, goalData: any) => {
    const token = authAPI.getToken();
    const response = await api.put(`/career-paths/goals/${goalId}`, goalData, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  deleteGoal: async (goalId: string) => {
    const token = authAPI.getToken();
    const response = await api.delete(`/career-paths/goals/${goalId}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getCareerInsights: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/career-paths/insights', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getUserProgress: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/career-paths/progress', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  }
};

// Job matching / success prediction
export const matchingAPI = {
  getMatchingJobs: async (
    limit = 6,
    options: { refresh?: boolean; page?: number } = {}
  ) => {
    const token = authAPI.getToken();
    const response = await api.get('/matching/jobs', {
      params: {
        limit,
        page: options.page || 1,
        ...(options.refresh ? { refresh: true } : {})
      },
      timeout: AI_REQUEST_TIMEOUT_MS,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getMatchingApplicants: async (jobId: string, limit = 10) => {
    const token = authAPI.getToken();
    const response = await api.get(`/matching/applicants/${jobId}`, {
      params: { limit },
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getMatchScore: async (jobId: string, applicantId: string) => {
    const token = authAPI.getToken();
    const response = await api.get(`/matching/score/${jobId}/${applicantId}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  }
};

// Company API calls
export const companyAPI = {
  getCompanies: async (params = {}) => {
    const response = await api.get('/companies', { params });
    return response.data;
  },

  getMyCompany: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/companies/mine', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getCompanyById: async (id: string) => {
    const response = await api.get(`/companies/${id}`);
    return response.data;
  },

  createCompany: async (companyData: any) => {
    const response = await api.post('/companies', companyData);
    return response.data;
  },

  updateCompany: async (id: string, companyData: any) => {
    const response = await api.put(`/companies/${id}`, companyData);
    return response.data;
  },

  uploadLogo: async (id: string, file: File) => {
    const formData = new FormData();
    formData.append('logo', file);
    const token = authAPI.getToken();
    const response = await api.post(`/companies/${id}/logo`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  deleteCompany: async (id: string) => {
    const response = await api.delete(`/companies/${id}`);
    return response.data;
  },

  uploadCompanyDocument: async (
    id: string,
    file: File,
    documentType: string
  ) => {
    const formData = new FormData();
    formData.append('document', file);
    formData.append('documentType', documentType);
    const response = await api.post(`/companies/${id}/documents`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  verifyCompany: async (
    id: string,
    verificationData: { isVerified: boolean; verificationNotes?: string }
  ) => {
    const response = await api.put(`/companies/${id}/verify`, verificationData);
    return response.data;
  },

  getScoringConfig: async (id: string) => {
    const response = await api.get(`/companies/${id}/scoring-config`);
    return response.data;
  },

  updateScoringConfig: async (id: string, scoringConfig: any) => {
    const response = await api.put(`/companies/${id}/scoring-config`, {
      scoringConfig
    });
    return response.data;
  },

  deleteScoringConfig: async (id: string) => {
    const response = await api.delete(`/companies/${id}/scoring-config`);
    return response.data;
  },

  uploadVerificationDocument: async (formData: FormData) => {
    const response = await api.post(
      '/companies/upload-verification-document',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      }
    );
    return response.data;
  },

  fixScoringConfigs: async () => {
    const response = await api.post('/companies/fix-scoring-configs');
    return response.data;
  },

  resetEmployerPassword: async (id: string, password?: string) => {
    const response = await api.post(`/companies/${id}/reset-password`, {
      ...(password ? { password } : {})
    });
    return response.data;
  }
};

// Category API calls
export const categoryAPI = {
  getCategories: async (params = {}) => {
    const response = await api.get('/categories', { params });
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.categories)) return data.categories;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.items)) return data.items;
    return [];
  },

  getCategory: async (id: string) => {
    const response = await api.get(`/categories/${id}`);
    return response.data;
  },

  getCategoryById: async (id: string) => {
    const response = await api.get(`/categories/${id}`);
    return response.data;
  }
};

// User API calls
export const userAPI = {
  getProfile: async () => {
    const response = await api.get('/users/profile');
    return response.data;
  },

  getUserById: async (id: string) => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },

  updateProfile: async (profileData: any) => {
    const response = await api.put('/users/profile', profileData);
    return response.data;
  },

  uploadPds: async (file: File) => {
    const formData = new FormData();
    formData.append('pds', file);
    const response = await api.post('/users/profile/pds', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  uploadProfilePicture: async (fileOrFormData: File | FormData) => {
    const formData =
      fileOrFormData instanceof FormData
        ? fileOrFormData
        : (() => {
            const fd = new FormData();
            fd.append('picture', fileOrFormData);
            return fd;
          })();
    const response = await api.post('/users/profile/picture', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000
    });
    return response.data;
  },

  getApplicants: async (params = {}) => {
    const token = authAPI.getToken();
    const response = await api.get('/users', {
      params: { role: 'applicant', ...params },
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  }
};

// Document API calls
export const documentAPI = {
  uploadDocument: async (
    file: File,
    type: string,
    onProgress?: (percent: number) => void
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);
    const token = authAPI.getToken();
    const response = await api.post('/documents', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      timeout: AI_REQUEST_TIMEOUT_MS,
      onUploadProgress: event => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded * 100) / event.total));
        }
      }
    });
    return response.data;
  },

  getMyDocuments: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/documents/my-documents', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  deleteDocument: async (documentId: string) => {
    const token = authAPI.getToken();
    const response = await api.delete(`/documents/${documentId}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getPdsData: async (documentId: string) => {
    const token = authAPI.getToken();
    const response = await api.get(`/documents/pds-data/${documentId}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  // Debug endpoint to see all PDS data entries
  getPdsDataDebug: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/documents/pds-data-debug', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  // Cleanup duplicate PDS data entries
  cleanupPdsData: async (keepOnePerDocument = true) => {
    const token = authAPI.getToken();
    const response = await api.delete('/documents/pds-data-cleanup', {
      params: { keepOnePerDocument: keepOnePerDocument.toString() },
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  // Generate resume from PDS data
  generateResume: async (
    documentId: string,
    targetIndustry = 'General',
    targetRole = 'Professional'
  ) => {
    const token = authAPI.getToken();
    const response = await api.post(
      `/documents/generate-resume/${documentId}`,
      {
        targetIndustry,
        targetRole
      },
      {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        timeout: AI_REQUEST_TIMEOUT_MS
      }
    );
    return response.data;
  },

  // Generate multiple resume variants for different industries
  generateResumeVariants: async (
    documentId: string,
    industries = ['Technology', 'Healthcare', 'Finance', 'Education']
  ) => {
    const token = authAPI.getToken();
    const response = await api.post(
      `/documents/generate-resume-variants/${documentId}`,
      {
        industries
      },
      {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      }
    );
    return response.data;
  },

  // Optimize resume for specific job
  optimizeResumeForJob: async (
    resumeData: any,
    jobDescription: string,
    jobTitle: string,
    companyName?: string
  ) => {
    const token = authAPI.getToken();
    const response = await api.post(
      '/documents/optimize-resume-for-job',
      {
        resumeData,
        jobDescription,
        jobTitle,
        companyName
      },
      {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      }
    );
    return response.data;
  },

  // Get saved resume for a document
  getSavedResume: async (documentId: string) => {
    const token = authAPI.getToken();
    const response = await api.get(`/documents/resume/${documentId}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      timeout: AI_REQUEST_TIMEOUT_MS,
      validateStatus: status => (status >= 200 && status < 300) || status === 202
    });
    return response.data;
  },

  // Fill profile (experience / education / certifications / summary) from resume AI parse
  applyResumeToProfile: async (documentId: string) => {
    const token = authAPI.getToken();
    const response = await api.post(
      `/documents/resume/${documentId}/apply-to-profile`,
      {},
      {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      }
    );
    return response.data;
  },

  // Force OpenAI to re-parse / rebuild ATS resume
  reprocessResume: async (documentId: string) => {
    const token = authAPI.getToken();
    const response = await api.post(
      `/documents/resume/${documentId}/reprocess`,
      {},
      {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        timeout: AI_REQUEST_TIMEOUT_MS
      }
    );
    return response.data;
  }
};

// Application API calls
export const applicationAPI = {
  submitApplication: async (payload: any) => {
    const token = authAPI.getToken();
    const response = await api.post('/applications', payload, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },
  getMyApplications: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/applications/list/my-applications', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },
  getApplicationsByApplicant: async (applicantId: string, params = {}) => {
    const token = authAPI.getToken();
    const response = await api.get('/applications', {
      params: { applicantId, ...params },
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },
  getAdminApplications: async (params = {}) => {
    const token = authAPI.getToken();
    const response = await api.get('/applications', {
      params,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },
  updateApplicationStatus: async (
    id: string,
    data: {
      status: string;
      notes?: string;
      interviewDate?: string;
      interviewLocation?: string;
      interviewType?: string;
      rejectionReason?: string;
    }
  ) => {
    const token = authAPI.getToken();
    const response = await api.patch(`/applications/${id}/status`, data, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },
  getApplicationCountsByJob: async (jobIds: string[]) => {
    if (!jobIds.length) return { counts: {} };
    const token = authAPI.getToken();
    const response = await api.get('/applications/counts-by-job', {
      params: { jobIds: jobIds.join(',') },
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },
  exportJobApplicants: async (jobId: string, format = 'csv') => {
    const token = authAPI.getToken();
    const response = await api.get(`/applications/export/job/${jobId}`, {
      params: { format },
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        Accept: format === 'csv' ? 'text/csv' : 'application/json'
      },
      responseType: format === 'csv' ? 'blob' : 'json'
    });
    return response.data;
  },
  exportAllApplicants: async (params = {}, format = 'csv') => {
    const token = authAPI.getToken();
    const response = await api.get('/applications/export/all', {
      params: { ...params, format },
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        Accept: format === 'csv' ? 'text/csv' : 'application/json'
      },
      responseType: format === 'csv' ? 'blob' : 'json'
    });
    return response.data;
  },
  exportRankedApplicants: async (params = {}, format = 'csv') => {
    const token = authAPI.getToken();
    const response = await api.get('/applications/export/rankings', {
      params: { ...params, format },
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        Accept: format === 'csv' ? 'text/csv' : 'application/json'
      },
      responseType: format === 'csv' ? 'blob' : 'json'
    });
    return response.data;
  }
};

// Analytics API (admin)
export const analyticsAPI = {
  getAdminHome: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/analytics/admin-home', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getDashboard: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/analytics/dashboard', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getCharts: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/analytics/charts', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getBreakdown: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/analytics/breakdown', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  },

  getInsights: async (breakdown: unknown) => {
    const token = authAPI.getToken();
    const response = await api.post(
      '/analytics/insights',
      { breakdown },
      {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      }
    );
    return response.data as {
      insights: Record<string, string>;
      source: 'openai' | 'rules';
    };
  },

  getSidebarStats: async () => {
    const token = authAPI.getToken();
    const response = await api.get('/stats/sidebar', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    return response.data;
  }
};

// Email Campaign API
export const emailCampaignAPI = {
  // Get all campaigns
  getCampaigns: async (params?: any) => {
    const response = await api.get('/email-campaigns', { params });
    return response.data;
  },

  // Get single campaign
  getCampaign: async (id: string) => {
    const response = await api.get(`/email-campaigns/${id}`);
    return response.data;
  },

  // Create campaign
  createCampaign: async (data: any) => {
    const response = await api.post('/email-campaigns', data);
    return response.data;
  },

  // Update campaign
  updateCampaign: async (id: string, data: any) => {
    const response = await api.put(`/email-campaigns/${id}`, data);
    return response.data;
  },

  // Delete campaign
  deleteCampaign: async (id: string) => {
    const response = await api.delete(`/email-campaigns/${id}`);
    return response.data;
  },

  // Get recipient count
  getRecipientCount: async (recipients: any) => {
    const response = await api.post('/email-campaigns/recipients/count', {
      recipients
    });
    return response.data;
  },

  // Send campaign
  sendCampaign: async (id: string) => {
    const response = await api.post(`/email-campaigns/${id}/send`);
    return response.data;
  },

  // Schedule campaign
  scheduleCampaign: async (id: string, scheduledDate: string) => {
    const response = await api.post(`/email-campaigns/${id}/schedule`, {
      scheduledDate
    });
    return response.data;
  },

  // Get statistics
  getStats: async () => {
    const response = await api.get('/email-campaigns/stats/overview');
    return response.data;
  },

  // Send test email
  sendTestEmail: async (data: {
    email: string;
    subject: string;
    content: string;
  }) => {
    const response = await api.post('/email-campaigns/test', data);
    return response.data;
  },

  // Get email template by type
  getTemplate: async (type: string) => {
    const response = await api.get(`/email-campaigns/templates/${type}`);
    return response.data;
  }
};

// Export the API instance for other services
export default api;
