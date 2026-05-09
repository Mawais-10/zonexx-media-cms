import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const getAllMedia = async (params = {}) => {
  const response = await axios.get(`${API_BASE_URL}/media`, { params });
  return response.data;
};

export const getMediaDetail = async (id) => {
  const response = await axios.get(`${API_BASE_URL}/media/${id}`);
  return response.data;
};

export const uploadMedia = async (formData) => {
  const response = await axios.post(`${API_BASE_URL}/media/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const deleteMedia = async (id) => {
  const response = await axios.delete(`${API_BASE_URL}/media/${id}`);
  return response.data;
};
