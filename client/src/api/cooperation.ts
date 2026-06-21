import request from '../utils/request';
import type { Cooperation, PageResult } from '../types';

export const cooperationApi = {
  getCooperations: (params?: {
    status?: string;
    businessUserId?: string;
    supervisorUserId?: string;
    influencerId?: string;
    keyword?: string;
    page?: number;
    pageSize?: number;
  }) => {
    return request.get<any, PageResult<Cooperation>>('/cooperations', { params });
  },
  
  getCooperation: (id: string) => {
    return request.get<any, Cooperation>(`/cooperations/${id}`);
  },
  
  createCooperation: (data: Partial<Cooperation>) => {
    return request.post<any, Cooperation>('/cooperations', data);
  },
  
  updateCooperation: (id: string, data: Partial<Cooperation>) => {
    return request.put<any, Cooperation>(`/cooperations/${id}`, data);
  },
  
  submitCooperation: (id: string, data: { supervisorUserId: string; supervisorUserName: string }) => {
    return request.post<any, Cooperation>(`/cooperations/${id}/submit`, data);
  },
  
  approveCooperation: (id: string, data: {
    budget: number;
    settlementMethod: string;
    remark?: string;
    supervisorUserId?: string;
  }) => {
    return request.post<any, Cooperation>(`/cooperations/${id}/approve`, data);
  },
  
  rejectCooperation: (id: string, data: { reason: string; supervisorUserId?: string }) => {
    return request.post<any, Cooperation>(`/cooperations/${id}/reject`, data);
  },
  
  startCooperation: (id: string) => {
    return request.post<any, Cooperation>(`/cooperations/${id}/start`);
  },
  
  cancelCooperation: (id: string) => {
    return request.post<any, Cooperation>(`/cooperations/${id}/cancel`);
  },
  
  deleteCooperation: (id: string) => {
    return request.delete<any, { success: boolean }>(`/cooperations/${id}`);
  },
  
  getStats: (params?: { userId?: string; role?: string }) => {
    return request.get<any, any>('/cooperations/stats/summary', { params });
  },
};
