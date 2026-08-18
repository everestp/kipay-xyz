import axios from 'axios';

export const apiClient = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    'http://localhost:8080/api/v1',

  // Send cookies when available.
  withCredentials: true,

  headers: {
    'Content-Type': 'application/json',
  },
});
