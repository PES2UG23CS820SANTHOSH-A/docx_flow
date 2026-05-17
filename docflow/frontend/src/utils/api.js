import axios from "axios";

const BASE = process.env.REACT_APP_API_URL || "";

const api = axios.create({ baseURL: BASE });

export const uploadDocument = (file, onProgress) => {
  const form = new FormData();
  form.append("file", file);
  return api.post("/api/documents/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (e) => onProgress && onProgress(Math.round((e.loaded * 100) / e.total)),
  });
};

export const listDocuments = () => api.get("/api/documents/");
export const getDocument = (id) => api.get(`/api/documents/${id}`);
export const deleteDocument = (id) => api.delete(`/api/documents/${id}`);

export const listRecords = (params) => api.get("/api/records/", { params });
export const updateRecord = (id, data) => api.patch(`/api/records/${id}`, data);

export const getDashboard = () => api.get("/api/dashboard/");
