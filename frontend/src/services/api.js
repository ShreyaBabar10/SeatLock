import axios from 'axios';

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    'http://localhost:8080/api',

  timeout: 30000,

  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to authenticated requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('seatlock_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },

  (error) => Promise.reject(error)
);

// Handle expired or invalid authentication
api.interceptors.response.use(
  (response) => response,

  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';

    if (
      status === 401 &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/register')
    ) {
      localStorage.removeItem('seatlock_token');

      window.dispatchEvent(
        new Event('seatlock:unauthorized')
      );
    }

    return Promise.reject(error);
  }
);

// Authentication
export const authAPI = {
  register: (data) => api.post('/auth/register', data),

  login: (data) => api.post('/auth/login', data),

  me: () => api.get('/auth/me'),
};

// Events
export const eventAPI = {
  getAll: (params = {}) =>
    api.get('/events', { params }),

  getById: (id) =>
    api.get(`/events/${id}`),

  getSeats: (id) =>
    api.get(`/events/${id}/seats`),

  create: (data) =>
    api.post('/events', data),
};

// Reservations
export const reservationAPI = {
  create: (data) =>
    api.post('/reservations', data),

  getById: (id) =>
    api.get(`/reservations/${id}`),

  cancel: (id) =>
    api.delete(`/reservations/${id}`),
};

// Payments
export const paymentAPI = {
  process: (data) =>
    api.post('/payments', data),
};

// Bookings
export const bookingAPI = {
  getAll: () =>
    api.get('/bookings'),

  getById: (id) =>
    api.get(`/bookings/${id}`),
};

// Tickets
export const ticketAPI = {
  getAll: () =>
    api.get('/tickets'),

  getByBooking: (bookingId) =>
    api.get(`/tickets/booking/${bookingId}`),
};

// Administration
export const adminAPI = {
  getBookings: (params = {}) =>
    api.get('/admin/bookings', { params }),
};

// Common error message handler
export const getErrorMessage = (error) => {
  return (
    error.response?.data?.message ||
    error.message ||
    'Something went wrong. Please try again.'
  );
};

export default api;