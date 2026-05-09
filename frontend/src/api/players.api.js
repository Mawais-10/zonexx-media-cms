import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const getAllPlayers = async (params = {}) => {
  const response = await axios.get(`${API_BASE_URL}/players`, { params });
  return response.data;
};

export const getPlayerDetail = async (id) => {
  const response = await axios.get(`${API_BASE_URL}/players/${id}`);
  return response.data;
};

export const getPlayerOnlineStatus = async (playerIds) => {
  const response = await axios.post(`${API_BASE_URL}/players/online-status`, { playerIds });
  return response.data;
};

export const getPlayerDiagnosis = async (playerIds) => {
  const response = await axios.post(`${API_BASE_URL}/players/diagnosis`, { playerIds });
  return response.data;
};

export const controlPlayer = async (playerId, action, value) => {
  const response = await axios.post(`${API_BASE_URL}/players/control`, { playerId, action, value });
  return response.data;
};
