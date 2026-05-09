import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const getAllSchedules = async () => {
  const response = await axios.get(`${API_BASE_URL}/scheduling`);
  return response.data;
};

export const getSchedule = async (id) => {
  const response = await axios.get(`${API_BASE_URL}/scheduling/${id}`);
  return response.data;
};

export const createSchedule = async (data) => {
  const response = await axios.post(`${API_BASE_URL}/scheduling`, data);
  return response.data;
};

export const updateSchedule = async (id, data) => {
  const response = await axios.put(`${API_BASE_URL}/scheduling/${id}`, data);
  return response.data;
};

export const deleteSchedule = async (id) => {
  const response = await axios.delete(`${API_BASE_URL}/scheduling/${id}`);
  return response.data;
};

export const publishNow = async (programId, playerIds) => {
  const response = await axios.post(`${API_BASE_URL}/scheduling/publish-now`, { programId, playerIds });
  return response.data;
};
