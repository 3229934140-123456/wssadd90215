import request from '../utils/request';
import type { User } from '../types';

export const userApi = {
  getUsers: (params?: { role?: string }) => {
    return request.get<any, User[]>('/users', { params });
  },
  
  getUser: (id: string) => {
    return request.get<any, User>(`/users/${id}`);
  },
  
  createUser: (data: Partial<User>) => {
    return request.post<any, User>('/users', data);
  },
  
  updateUser: (id: string, data: Partial<User>) => {
    return request.put<any, User>(`/users/${id}`, data);
  },
  
  deleteUser: (id: string) => {
    return request.delete<any, { success: boolean }>(`/users/${id}`);
  },
  
  login: (userId: string) => {
    return request.post<any, User>('/users/login', { userId });
  },
};
