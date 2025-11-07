// services/jobsService.js
import api from "@/utils/axiosConfig";

/* ---------- Services ---------- */
export async function fetchServices() {
  const { data } = await api.get("/api/services/");
  return Array.isArray(data) ? data : [];
}

/* ---------- Jobs ---------- */
export async function createJob(payload) {
  const { data } = await api.post("/api/jobs/", payload);
  return data;
}
export const listMyJobs = (params = {}) =>
  api.get("/api/jobs/", { params: { mine: "true", ...params } });
export const listMyJobMetrics = (params = {}) =>
  api.get("/api/jobs/metrics/", { params });
export const getJobMetrics = (params = {}) => listMyJobMetrics(params); // alias
export const archiveJob = (jobId) => api.delete(`/api/jobs/${jobId}/`);
export const getJob = (jobId) => api.get(`/api/jobs/${jobId}/`);
export const updateJob = (jobId, payload) =>
  api.patch(`/api/jobs/${jobId}/`, payload);

/* ---------- Applications ---------- */
// export const listApplicants = (jobId) =>
//   api.get(`/api/job-applications/`, { params: { job: jobId } });
// export const listApplications = (jobId) => listApplicants(jobId); // alias

/* ---------- Applications ---------- */

// Employer context (keep as-is): filter by a specific job id
export const listApplicants = (jobId) =>
  api.get(`/api/job-applications/`, { params: { job: jobId } });

// Cleaner context: list *my* applications (no forced job filter); accepts optional params
export const listApplications = (params = {}) =>
  api.get(`/api/job-applications/`, { params });

// (optional) direct fetch by absolute URL for pagination cursors
export const fetchApplicationsByUrl = (url) => api.get(url);


export const listAllApplicants = () =>
  api.get(`/api/job-applications/`); // employer-scoped on backend

export const acceptApplication = (applicationId) =>
  api.post(`/api/job-applications/${applicationId}/accept/`);
export const rejectApplication = (applicationId, reason = "") =>
  api.post(`/api/job-applications/${applicationId}/reject/`, { reason });

/* ---------- Shortlist ---------- */
export const listShortlist = () => api.get(`/api/shortlist/`);
export const createShortlist = ({ job, cleaner }) =>
  api.post(`/api/shortlist/`, { job, cleaner });
export const deleteShortlist = (id) => api.delete(`/api/shortlist/${id}/`);

// --- Application detail ---
export const getApplication = (applicationId) =>
  api.get(`/api/job-applications/${applicationId}/`);

