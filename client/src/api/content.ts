import request from '../utils/request';
import type { ContentRecord, PageResult } from '../types';

export const contentApi = {
  getContents: (params?: {
    status?: string;
    cooperationId?: string;
    createdBy?: string;
    page?: number;
    pageSize?: number;
  }) => {
    return request.get<any, PageResult<ContentRecord>>('/contents', { params });
  },
  
  getContent: (id: string) => {
    return request.get<any, ContentRecord>(`/contents/${id}`);
  },
  
  createContent: (data: Partial<ContentRecord> & { cooperationId: string; createdBy: string }) => {
    return request.post<any, ContentRecord>('/contents', data);
  },
  
  updateContent: (id: string, data: Partial<ContentRecord>) => {
    return request.put<any, ContentRecord>(`/contents/${id}`, data);
  },
  
  submitContent: (id: string, data: { cooperationId: string }) => {
    return request.post<any, ContentRecord>(`/contents/${id}/submit`, data);
  },
  
  approveContent: (id: string, data: {
    reviewerUserId: string;
    reviewRemark?: string;
    cooperationId: string;
  }) => {
    return request.post<any, ContentRecord>(`/contents/${id}/approve`, data);
  },
  
  rejectContent: (id: string, data: {
    reviewerUserId: string;
    reviewRemark?: string;
    cooperationId: string;
  }) => {
    return request.post<any, ContentRecord>(`/contents/${id}/reject`, data);
  },
  
  deleteContent: (id: string) => {
    return request.delete<any, { success: boolean }>(`/contents/${id}`);
  },

  updateStats: (id: string, data: { playCount?: number; impressions?: number }) => {
    return request.post<any, ContentRecord>(`/contents/${id}/stats`, data);
  },
};
