import request from '../utils/request';
import type { Notification, PageResult } from '../types';

export const notificationApi = {
  getNotifications: (params?: {
    userId: string;
    isRead?: boolean;
    type?: string;
    page?: number;
    pageSize?: number;
  }) => {
    return request.get<any, PageResult<Notification> & { unreadCount: number }>('/notifications', { params });
  },
  
  getUnreadCount: (userId: string) => {
    return request.get<any, { count: number }>('/notifications/unread/count', {
      params: { userId },
    });
  },
  
  markAsRead: (id: string) => {
    return request.post<any, { success: boolean }>(`/notifications/${id}/read`);
  },
  
  markAllAsRead: (userId: string) => {
    return request.post<any, { success: boolean }>('/notifications/read-all', { userId });
  },
  
  deleteNotification: (id: string) => {
    return request.delete<any, { success: boolean }>(`/notifications/${id}`);
  },
};
