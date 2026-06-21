import request from '../utils/request';
import type { CommissionApproval, PageResult } from '../types';

export const commissionApi = {
  getApprovals: (params?: {
    overallStatus?: string;
    currentStep?: string;
    isAbnormal?: boolean;
    page?: number;
    pageSize?: number;
  }) => {
    return request.get<any, PageResult<CommissionApproval>>('/commissions', { params });
  },
  
  getApproval: (id: string) => {
    return request.get<any, CommissionApproval>(`/commissions/${id}`);
  },
  
  getByCooperation: (cooperationId: string) => {
    return request.get<any, CommissionApproval | null>(`/commissions/cooperation/${cooperationId}`);
  },
  
  createApproval: (data: {
    cooperationId: string;
    baseFee: number;
    visitReward: number;
    commission: number;
    viralReward: number;
    deduction: number;
    finalAmount: number;
    isAbnormal: boolean;
    abnormalReason?: string;
  }) => {
    return request.post<any, CommissionApproval>('/commissions', data);
  },
  
  updateApproval: (id: string, data: {
    baseFee?: number;
    visitReward?: number;
    commission?: number;
    viralReward?: number;
    deduction?: number;
    finalAmount?: number;
  }) => {
    return request.put<any, CommissionApproval>(`/commissions/${id}`, data);
  },
  
  approveMarketing: (id: string, data: { userId: string; remark?: string }) => {
    return request.post<any, CommissionApproval>(`/commissions/${id}/approve/marketing`, data);
  },
  
  approveStore: (id: string, data: { userId: string; remark?: string }) => {
    return request.post<any, CommissionApproval>(`/commissions/${id}/approve/store`, data);
  },
  
  approveFinance: (id: string, data: { userId: string; remark?: string }) => {
    return request.post<any, CommissionApproval>(`/commissions/${id}/approve/finance`, data);
  },
  
  reject: (id: string, data: { userId: string; remark: string; step: string }) => {
    return request.post<any, CommissionApproval>(`/commissions/${id}/reject`, data);
  },

  pay: (id: string, data: { paymentVoucher?: string; paymentRemark?: string; paidAmount?: number }) => {
    return request.post<any, CommissionApproval>(`/commissions/${id}/pay`, data);
  },

  getViralPreview: (cooperationId: string) => {
    return request.post<any, {
      triggered: boolean;
      reward: number;
      reason: string;
      threshold: number;
      actual: number;
    }>('/commissions/viral-preview', { cooperationId });
  },
};
