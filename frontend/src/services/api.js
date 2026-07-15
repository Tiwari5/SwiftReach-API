import axios from 'axios';

const API_BASE_URL = 'https://swiftreach-backend.onrender.com/api';

// 🔐 Authentication Endpoint (Secure Object Binding Injection)
export const loginUser = async (username, password) => {
  return await axios.post(`${API_BASE_URL}/auth/login`, { username, password });
};

// 📥 Contacts Multi-tenant Endpoints (Accepting Config Headers safely)
export const getAllContacts = (config = {}) => {
  return axios.get(`${API_BASE_URL}/contacts`, config);
};

export const getChatHistory = (contactId, config = {}) => {
  return axios.get(`${API_BASE_URL}/contacts/messages/${contactId}`, config); // Fixed endpoint mapping tracking
};

export const updateChatStatus = (contactId, status, config = {}) => {
  return axios.put(`${API_BASE_URL}/contacts/${contactId}/status?status=${status}`, {}, config);
};

export const deleteChatAndHistory = (contactId, config = {}) => {
  return axios.delete(`${API_BASE_URL}/contacts/${contactId}`, config);
};

// 📢 Campaign Endpoints
export const triggerBulkBroadcast = (formData, config = {}) => {
  return axios.post(`${API_BASE_URL}/campaign/broadcast`, formData, config);
};