import { v4 as uuidv4 } from 'uuid';
import { Router } from 'express';
import { getById, create, update, query, sum, count } from '../database/db.js';
import { sendNotification } from './notifications.js';
import dayjs from 'dayjs';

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
      appointments: Number(appointments) || 0,
      visits: Number(visits) || 0,
      transactions: Number(transactions) || 0,
      transactionAmount: Number(transactionAmount) || 0,
      refunds: Number(refunds) || 0,
      refundAmount: Number(refundAmount) || 0,
    });
  } else {
    record = create('performanceDailies', {
      id: uuidv4(),
      cooperationId,
      influencerId,
      date,
      appointments: Number(appointments) || 0,
      visits: Number(visits) || 0,
      transactions: Number(transactions) || 0,
      transactionAmount: Number(transactionAmount) || 0,
      refunds: Number(refunds) || 0,
      refundAmount: Number(refundAmount) || 0,
    });
  }

  res.json(record);
});

function fmtDelta(label: string, cur: number, prev: number) {
  const delta = cur - prev;
  if (delta > 0) return `${label}+${delta}`;
  if (delta < 0) return `${label}${delta}`;
  return `${label}无变化`;
}

router.post('/daily/generate-diff', (req, res) => {
  const { date } = req.body;
  const targetDate = date || dayjs().format('YYYY-MM-DD');
  const prevDate = dayjs(targetDate).subtract(1, 'day').format('YYYY-MM-DD');

  const allCoops = query('cooperations', {}).list;
  const todayRecords = query('performanceDailies', { date: targetDate }).list;
  const prevRecords = query('performanceDailies', { date: prevDate }).list;

  const todayMap = new Map(todayRecords.map(r => [r.cooperationId, r]));
  const prevMap = new Map(prevRecords.map(r => [r.cooperationId, r]));

  const sentIds: string[] = [];

  for (const coop of allCoops) {
    const today = todayMap.get(coop.id);
    const prev = prevMap.get(coop.id);

    const curAppt = today?.appointments || 0;
    const prevAppt = prev?.appointments || 0;
    const curVisit = today?.visits || 0;
    const prevVisit = prev?.visits || 0;
    const curTrans = today?.transactions || 0;
    const prevTrans = prev?.transactions || 0;
    const curRefund = today?.refunds || 0;
    const prevRefund = prev?.refunds || 0;

    if (curAppt === prevAppt && curVisit === prevVisit && curTrans === prevTrans && curRefund === prevRefund) {
      if (!today) continue;
    }

    const summaryParts = [
      fmtDelta('预约', curAppt, prevAppt),
      fmtDelta('到院', curVisit, prevVisit),
      fmtDelta('成交', curTrans, prevTrans),
      fmtDelta('退款', curRefund, prevRefund),
    ];

    const content = `【${targetDate}】${coop.influencerNickname} - ${coop.mainProject}：${summaryParts.join('，')}`;
    const title = `${targetDate}业绩变化：${coop.influencerNickname}`;

    const receivers = new Set<string>();
    if (coop.businessUserId) receivers.add(coop.businessUserId);
    if (coop.supervisorUserId) receivers.add(coop.supervisorUserId);

    for (const uid of receivers) {
      const nid = sendNotification({
        type: 'daily_performance',
        title,
        content,
        userId: uid,
        relatedId: coop.id,
        relatedType: 'cooperation',
      });
      sentIds.push(nid);
    }
  }

  res.json({
    date: targetDate,
    prevDate,
    affectedCooperations: Array.from(new Set([...todayRecords.map(r => r.cooperationId), ...prevRecords.map(r => r.cooperationId)])).length,
    sentCount: sentIds.length,
    sentIds,
  });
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
    amount: Number(amount) || 0,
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
