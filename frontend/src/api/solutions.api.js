import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const getAllSolutions = async (params = {}) => {
  const response = await axios.get(`${API_BASE_URL}/solutions`, { params });
  return response.data;
};

export const getSolution = async (id) => {
  const response = await axios.get(`${API_BASE_URL}/solutions/${id}`);
  return response.data;
};

export const createSolution = async (data) => {
  const response = await axios.post(`${API_BASE_URL}/solutions`, data);
  return response.data;
};

export const updateSolution = async (id, data) => {
  const response = await axios.put(`${API_BASE_URL}/solutions/${id}`, data);
  return response.data;
};

export const deleteSolution = async (id) => {
  const response = await axios.delete(`${API_BASE_URL}/solutions/${id}`);
  return response.data;
};

export const publishSolution = async (programId, playerIds, globalSchedule) => {
  const response = await axios.post(`${API_BASE_URL}/solutions/publish`, { programId, playerIds, globalSchedule });
  return response.data;
};
