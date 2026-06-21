import request from '../utils/request';
import type { ContractRule } from '../types';

export const contractApi = {
  getRules: () => {
    return request.get<any, ContractRule[]>('/contracts');
  },
  
  getRule: (level: string) => {
    return request.get<any, ContractRule>(`/contracts/${level}`);
  },
  
  createRule: (data: Partial<ContractRule>) => {
    return request.post<any, ContractRule>('/contracts', data);
  },
  
  updateRule: (id: string, data: Partial<ContractRule>) => {
    return request.put<any, ContractRule>(`/contracts/${id}`, data);
  },
  
  deleteRule: (id: string) => {
    return request.delete<any, { success: boolean }>(`/contracts/${id}`);
  },
  
  calculateCommission: (cooperationId: string) => {
    return request.post<any, {
      baseFee: number;
      visitReward: number;
      commission: number;
      viralReward: number;
      totalVisits: number;
      totalTransactionAmount: number;
      totalAmount: number;
      rule: ContractRule;
      isAbnormal: boolean;
      abnormalReason: string;
    }>(`/contracts/calculate/${cooperationId}`);
  },
};
