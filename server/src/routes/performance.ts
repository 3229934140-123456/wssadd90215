import { v4 as uuidv4 } from 'uuid';
import { Router } from 'express';
import { getById, create, update, query, sum, count } from '../database/db.js';

export const router = Router();

router.get('/daily', (req, res) => {
  const { cooperationId, influencerId, startDate, endDate } = req.query;
  
  const filters: Record<string, any> = {};
  
  if (cooperationId) {
    filters.cooperationId = cooperationId;
  }
  
  if (influencerId) {
    filters.influencerId = influencerId;
  }
  
  if (startDate) {
    filters['date_gte'] = startDate;
  }
  
  if (endDate) {
    filters['date_lte'] = endDate;
  }
  
  const records = query('performanceDailies', filters, {
    sortBy: 'date',
    sortOrder: 'desc',
  }).list;
  
  res.json(records);
});

router.get('/summary', (req, res) => {
  const { cooperationId, influencerId, startDate, endDate } = req.query;
  
  const filters: Record<string, any> = {};
  
  if (cooperationId) {
    filters.cooperationId = cooperationId;
  }
  
  if (influencerId) {
    filters.influencerId = influencerId;
  }
  
  if (startDate) {
    filters['date_gte'] = startDate;
  }
  
  if (endDate) {
    filters['date_lte'] = endDate;
  }
  
  const days = count('performanceDailies', filters);
  const totalAppointments = sum('performanceDailies', 'appointments', filters);
  const totalVisits = sum('performanceDailies', 'visits', filters);
  const totalTransactions = sum('performanceDailies', 'transactions', filters);
  const totalTransactionAmount = sum('performanceDailies', 'transactionAmount', filters);
  const totalRefunds = sum('performanceDailies', 'refunds', filters);
  const totalRefundAmount = sum('performanceDailies', 'refundAmount', filters);
  
  res.json({
    days,
    totalAppointments,
    totalVisits,
    totalTransactions,
    totalTransactionAmount,
    totalRefunds,
    totalRefundAmount,
  });
});

router.post('/daily', (req, res) => {
  const { cooperationId, influencerId, date, appointments, visits, transactions, transactionAmount, refunds, refundAmount } = req.body;
  
  const existing = query('performanceDailies', { cooperationId, date }).list[0];
  
  let record;
  if (existing) {
    record = update('performanceDailies', existing.id, {
      influencerId,
      appointments: appointments || 0,
      visits: visits || 0,
      transactions: transactions || 0,
      transactionAmount: transactionAmount || 0,
      refunds: refunds || 0,
      refundAmount: refundAmount || 0,
    });
  } else {
    record = create('performanceDailies', {
      id: uuidv4(),
      cooperationId,
      influencerId,
      date,
      appointments: appointments || 0,
      visits: visits || 0,
      transactions: transactions || 0,
      transactionAmount: transactionAmount || 0,
      refunds: refunds || 0,
      refundAmount: refundAmount || 0,
    });
  }
  
  res.json(record);
});

router.get('/orders', (req, res) => {
  const { cooperationId, influencerId, status, page = 1, pageSize = 20 } = req.query;
  
  const filters: Record<string, any> = {};
  
  if (cooperationId) {
    filters.cooperationId = cooperationId;
  }
  
  if (influencerId) {
    filters.influencerId = influencerId;
  }
  
  if (status) {
    filters.status = status;
  }
  
  const result = query('transactionOrders', filters, {
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: Number(page),
    pageSize: Number(pageSize),
  });
  
  res.json({
    list: result.list,
    total: result.total,
    page: Number(page),
    pageSize: Number(pageSize),
  });
});

router.post('/orders/:id/attribute', (req, res) => {
  const { evidence, attributedBy, cooperationId, influencerId } = req.body;
  
  const existing = getById('transactionOrders', req.params.id);
  if (!existing) {
    res.status(404).json({ error: '订单不存在' });
    return;
  }
  
  const updates: Record<string, any> = {
    attributionEvidence: evidence || '',
    attributedBy,
    attributedAt: new Date().toISOString(),
  };
  
  if (cooperationId !== undefined && cooperationId !== null) {
    updates.cooperationId = cooperationId;
  }
  
  if (influencerId !== undefined && influencerId !== null) {
    updates.influencerId = influencerId;
  }
  
  const order = update('transactionOrders', req.params.id, updates);
  
  res.json(order);
});

router.post('/orders', (req, res) => {
  const { cooperationId, influencerId, orderNo, customerName, customerPhone, projectName, amount, status, storeName } = req.body;
  
  const order = create('transactionOrders', {
    id: uuidv4(),
    cooperationId: cooperationId || null,
    influencerId: influencerId || null,
    orderNo,
    customerName: customerName || '',
    customerPhone: customerPhone || '',
    projectName: projectName || '',
    amount: amount || 0,
    status: status || 'pending',
    storeName: storeName || '',
  });
  
  res.status(201).json(order);
});

router.get('/orders/trend', (req, res) => {
  const { cooperationId, days = 7 } = req.query;
  
  const records = query('performanceDailies', { cooperationId: cooperationId as string }, {
    sortBy: 'date',
    sortOrder: 'desc',
    page: 1,
    pageSize: Number(days),
  }).list;
  
  const reversed = records.reverse();
  res.json(reversed);
});
