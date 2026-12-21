import api from './api';

export const ticketVerificationAPI = {

    inspect: (data) =>
        api.post('/admin/tickets/inspect', data),

    confirmEntry: (data) =>
        api.post('/admin/tickets/confirm-entry', data),

};