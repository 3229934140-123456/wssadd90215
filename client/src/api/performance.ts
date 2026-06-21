import request from '../utils/request';
import type { PerformanceDaily, TransactionOrder, PageResult } from '../types';

export const performanceApi = {
  getDaily: (params?: {
    cooperationId?: string;
    influencerId?: string;
    startDate?: string;
    endDate?: string;
  }) => {
    return request.get<any, PerformanceDaily[]>('/performance/daily', { params });
  },
  
  getSummary: (params?: {
    cooperationId?: string;
    influencerId?: string;
    startDate?: string;
    endDate?: string;
  }) => {
    return request.get<any, {
      days: number;
      totalAppointments: number;
      totalVisits: number;
      totalTransactions: number;
      totalTransactionAmount: number;
      totalRefunds: number;
      totalRefundAmount: number;
    }>('/performance/summary', { params });
  },
  
  addDaily: (data: {
    cooperationId: string;
    influencerId: string;
    date: string;
    appointments?: number;
    visits?: number;
    transactions?: number;
    transactionAmount?: number;
    refunds?: number;
    refundAmount?: number;
  }) => {
    return request.post<any, PerformanceDaily>('/performance/daily', data);
  },
  
  getOrders: (params?: {
    cooperationId?: string;
    influencerId?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  }) => {
    return request.get<any, PageResult<TransactionOrder>>('/performance/orders', { params });
  },
  
  attributeOrder: (id: string, data: {
    evidence: string;
    attributedBy: string;
    cooperationId?: string;
    influencerId?: string;
  }) => {
    return request.post<any, TransactionOrder>(`/performance/orders/${id}/attribute`, data);
  },
  
  createOrder: (data: Partial<TransactionOrder>) => {
    return request.post<any, TransactionOrder>('/performance/orders', data);
  },
  
  getTrend: (cooperationId: string, days?: number) => {
    return request.get<any, PerformanceDaily[]>('/performance/orders/trend', {
      params: { cooperationId, days },
    });
  },

  generateDailyDiff: (date?: string) => {
    return request.post<any, {
      date: string;
      prevDate: string;
      affectedCooperations: number;
      sentCount: number;
      sentIds: string[];
    }>('/performance/daily/generate-diff', { date });
  },
};
