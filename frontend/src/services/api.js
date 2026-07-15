import axios from 'axios';

const API_BASE_URL = 'https://swiftreach-backend.onrender.com/api';


export const loginUser = async (username, password) => {
  return await axios.post(`${API_BASE_URL}/auth/login`, { username, password });
};

export const getAllContacts = (config = {}) => {
  return axios.get(`${API_BASE_URL}/contacts`, config);
};

export const getChatHistory = (contactId, config = {}) => {
  return axios.get(`${API_BASE_URL}/contacts/messages/${contactId}`, config);
};

export const updateChatStatus = (contactId, status, config = {}) => {
  return axios.put(`${API_BASE_URL}/contacts/${contactId}/status?status=${status}`, {}, config);
};

export const deleteChatAndHistory = (contactId, config = {}) => {
  return axios.delete(`${API_BASE_URL}/contacts/${contactId}`, config);
};


export const triggerBulkBroadcast = (formData, config = {}) => {
  return axios.post(`${API_BASE_URL}/campaign/broadcast`, formData, config);
};