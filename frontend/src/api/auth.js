import { api } from './client';

export const login = (email, password) => api.post('/auth/login.php', { email, password });
export const logout = () => api.post('/auth/logout.php');
export const register = (name, email, password) => api.post('/auth/register.php', { name, email, password });
export const getMe = () => api.get('/auth/me.php');
