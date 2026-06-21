import { getById, create, update, remove, query, count } from '../database/db.js';
import { Router } from 'express';

export const router = Router();

export function sendNotification({
  type,
  title,
  content,
  userId,
  relatedId,
  relatedType,
}: {
  type: string;
  title: string;
  content: string;
  userId: string;
  relatedId?: string;
  relatedType?: string;
}) {
  const notification = create('notifications', {
    type,
    title,
    content,
    userId,
    relatedId: relatedId || null,
    relatedType: relatedType || null,
    isRead: false,
  });
  
  return notification.id;
}

router.get('/', (req, res) => {
  const { userId, isRead, type, page = 1, pageSize = 20 } = req.query;
  
  const filters: Record<string, any> = { userId };
  
  if (isRead !== undefined && isRead !== '') {
    filters.isRead = isRead === 'true';
  }
  
  if (type) {
    filters.type = type;
  }
  
  const { list: notifications, total } = query('notifications', filters, {
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: Number(page),
    pageSize: Number(pageSize),
  });
  
  const unreadCount = count('notifications', { userId, isRead: false });
  
  res.json({
    list: notifications,
    total,
    unreadCount,
    page: Number(page),
    pageSize: Number(pageSize),
  });
});

router.get('/unread/count', (req, res) => {
  const { userId } = req.query;
  
  const result = count('notifications', { userId, isRead: false });
  
  res.json({ count: result });
});

router.post('/:id/read', (req, res) => {
  const result = update('notifications', req.params.id, { isRead: true });
  if (!result) {
    res.status(404).json({ error: '通知不存在' });
    return;
  }
  res.json({ success: true });
});

router.post('/read-all', (req, res) => {
  const { userId } = req.body;
  
  const { list: unreadNotifications } = query('notifications', { userId, isRead: false });
  
  for (const notification of unreadNotifications) {
    update('notifications', notification.id, { isRead: true });
  }
  
  res.json({ success: true });
});

router.delete('/:id', (req, res) => {
  const success = remove('notifications', req.params.id);
  if (!success) {
    res.status(404).json({ error: '通知不存在' });
    return;
  }
  res.json({ success: true });
});

router.post('/daily-performance', (req, res) => {
  const { userId, date, data } = req.body;
  
  const content = `${date}业绩数据：预约${data.appointments || 0}人，到院${data.visits || 0}人，成交${data.transactions || 0}单，成交金额${(data.transactionAmount || 0).toLocaleString()}元`;
  
  const id = sendNotification({
    type: 'daily_performance',
    title: '每日业绩推送',
    content,
    userId,
  });
  
  res.json({ id, success: true });
});

router.post('/commission-warning', (req, res) => {
  const { userId, amount, reason, relatedId } = req.body;
  
  const id = sendNotification({
    type: 'commission_warning',
    title: '佣金异常提醒',
    content: reason || '佣金金额异常，请关注',
    userId,
    relatedId,
    relatedType: 'commission',
  });
  
  res.json({ id, success: true });
});

router.post('/budget-warning', (req, res) => {
  const { userId, amount, budget, relatedId } = req.body;
  
  const id = sendNotification({
    type: 'budget_warning',
    title: '预算异常提醒',
    content: `报价${amount.toLocaleString()}元超出预算${budget.toLocaleString()}元`,
    userId,
    relatedId,
    relatedType: 'cooperation',
  });
  
  res.json({ id, success: true });
});
