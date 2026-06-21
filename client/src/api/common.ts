import request from '../utils/request';
import type { Store, Project } from '../types';

export const commonApi = {
  getStores: () => {
    return request.get<any, Store[]>('/common/stores');
  },
  
  createStore: (data: Partial<Store>) => {
    return request.post<any, Store>('/common/stores', data);
  },
  
  getProjects: (params?: { category?: string }) => {
    return request.get<any, Project[]>('/common/projects', { params });
  },
  
  createProject: (data: Partial<Project>) => {
    return request.post<any, Project>('/common/projects', data);
  },
  
  getPlatforms: () => {
    return request.get<any, { value: string; label: string }[]>('/common/platforms');
  },
  
  getLevels: () => {
    return request.get<any, { value: string; label: string }[]>('/common/levels');
  },
  
  getRoles: () => {
    return request.get<any, { value: string; label: string }[]>('/common/roles');
  },
  
  getDashboardStats: (params?: { userId?: string; role?: string }) => {
    return request.get<any, any>('/common/dashboard/stats', { params });
  },
};
