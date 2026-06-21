import request from '../utils/request';
import type { Influencer, InfluencerScore, PageResult } from '../types';

export const influencerApi = {
  getInfluencers: (params?: {
    level?: string;
    platform?: string;
    keyword?: string;
    page?: number;
    pageSize?: number;
  }) => {
    return request.get<any, PageResult<Influencer>>('/influencers', { params });
  },
  
  getInfluencer: (id: string) => {
    return request.get<any, Influencer>(`/influencers/${id}`);
  },
  
  createInfluencer: (data: Partial<Influencer>) => {
    return request.post<any, Influencer>('/influencers', data);
  },
  
  updateInfluencer: (id: string, data: Partial<Influencer>) => {
    return request.put<any, Influencer>(`/influencers/${id}`, data);
  },
  
  deleteInfluencer: (id: string) => {
    return request.delete<any, { success: boolean }>(`/influencers/${id}`);
  },
  
  addScore: (id: string, data: {
    cooperationId: string;
    businessUserId: string;
    score: number;
    comment?: string;
    dimensions?: {
      contentQuality: number;
      cooperationAttitude: number;
      deliveryTimeliness: number;
      conversionEffect: number;
    };
  }) => {
    return request.post<any, { success: boolean; id: string }>(`/influencers/${id}/score`, data);
  },
};
