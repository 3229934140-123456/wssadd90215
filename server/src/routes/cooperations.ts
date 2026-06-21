import { Router } from 'express';
import { getById, create, update, remove, query, sum, count } from '../database/db.js';
import { sendNotification } from './notifications.js';

export const router = Router();

router.get('/', (req, res) => {
  const { status, businessUserId, supervisorUserId, influencerId, keyword, page = 1, pageSize = 20 } = req.query;
  
  const filters: Record<string, any> = {};
  
  if (status) {
    filters.status = status;
  }
  
  if (businessUserId) {
    filters.businessUserId = businessUserId;
  }
  
  if (supervisorUserId) {
    filters.supervisorUserId = supervisorUserId;
  }
  
  if (influencerId) {
    filters.influencerId = influencerId;
  }
  
  if (keyword) {
    filters['influencerNickname__mainProject_or'] = keyword;
  }
  
  const result = query('cooperations', filters, {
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

router.get('/:id', (req, res) => {
  const cooperation = getById('cooperations', req.params.id);
  if (!cooperation) {
    res.status(404).json({ error: '合作不存在' });
    return;
  }
  
  const contents = query('contentRecords', { cooperationId: req.params.id }, {
    sortBy: 'createdAt',
    sortOrder: 'desc',
  }).list;
  
  const commission = query('commissionApprovals', { cooperationId: req.params.id }).list[0] || null;
  
  const performanceRecords = query('performanceDailies', { cooperationId: req.params.id }, {
    sortBy: 'date',
    sortOrder: 'desc',
  }).list;
  
  const performanceMap = new Map<string, any>();
  for (const record of performanceRecords) {
    const date = record.date;
    if (!performanceMap.has(date)) {
      performanceMap.set(date, {
        date,
        appointments: 0,
        visits: 0,
        transactions: 0,
        transactionAmount: 0,
        refunds: 0,
        refundAmount: 0,
      });
    }
    const agg = performanceMap.get(date);
    agg.appointments += record.appointments || 0;
    agg.visits += record.visits || 0;
    agg.transactions += record.transactions || 0;
    agg.transactionAmount += record.transactionAmount || 0;
    agg.refunds += record.refunds || 0;
    agg.refundAmount += record.refundAmount || 0;
  }
  
  const performance = Array.from(performanceMap.values())
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 30);
  
  const orders = query('transactionOrders', { cooperationId: req.params.id }, {
    sortBy: 'createdAt',
    sortOrder: 'desc',
  }).list;
  
  res.json({
    ...cooperation,
    contents,
    commission,
    performance,
    orders,
  });
});

router.post('/', (req, res) => {
  const {
    influencerId, influencerNickname, influencerLevel, platform,
    businessUserId, businessUserName, quote, expectedStore, mainProject, remark
  } = req.body;
  
  const cooperation = create('cooperations', {
    influencerId,
    influencerNickname,
    influencerLevel,
    platform,
    businessUserId,
    businessUserName,
    quote,
    expectedStore,
    mainProject,
    status: 'draft',
    remark: remark || '',
  });
  
  res.status(201).json(cooperation);
});

router.put('/:id', (req, res) => {
  const { quote, expectedStore, mainProject, remark } = req.body;
  
  const coop = getById('cooperations', req.params.id);
  if (!coop || coop.status !== 'draft') {
    res.status(400).json({ error: '只能编辑草稿状态的合作' });
    return;
  }
  
  const cooperation = update('cooperations', req.params.id, {
    quote,
    expectedStore,
    mainProject,
    remark: remark || '',
  });
  
  res.json(cooperation);
});

router.post('/:id/submit', (req, res) => {
  const { supervisorUserId, supervisorUserName } = req.body;
  
  const coop = getById('cooperations', req.params.id);
  if (!coop) {
    res.status(404).json({ error: '合作不存在' });
    return;
  }
  
  const cooperation = update('cooperations', req.params.id, {
    status: 'pending_approval',
    supervisorUserId,
    supervisorUserName,
    submittedAt: new Date().toISOString(),
  });
  
  if (supervisorUserId) {
    sendNotification({
      type: 'cooperation_submitted',
      title: '新合作申请待审批',
      content: `${coop.influencerNickname}提交了新的合作申请，报价${coop.quote.toLocaleString()}元`,
      userId: supervisorUserId,
      relatedId: req.params.id,
      relatedType: 'cooperation',
    });
  }
  
  res.json(cooperation);
});

router.post('/:id/approve', (req, res) => {
  const { budget, settlementMethod, remark, supervisorUserId } = req.body;
  
  const coop = getById('cooperations', req.params.id);
  if (!coop) {
    res.status(404).json({ error: '合作不存在' });
    return;
  }
  
  const rule = query('contractRules', { level: coop.influencerLevel }).list[0];
  let isAbnormal = false;
  let abnormalReason = '';
  
  if (rule && budget > rule.baseFee * 1.5) {
    isAbnormal = true;
    abnormalReason = `预算${budget}元超过该等级基础费${rule.baseFee}元的150%`;
  }
  
  const cooperation = update('cooperations', req.params.id, {
    status: 'approved',
    budget,
    settlementMethod,
    remark: remark || '',
    approvedAt: new Date().toISOString(),
  });
  
  if (coop.businessUserId) {
    sendNotification({
      type: 'cooperation_approved',
      title: '合作申请已通过',
      content: `${coop.influencerNickname}的合作申请已通过，预算${budget.toLocaleString()}元`,
      userId: coop.businessUserId,
      relatedId: req.params.id,
      relatedType: 'cooperation',
    });
  }
  
  if (isAbnormal && supervisorUserId) {
    sendNotification({
      type: 'budget_warning',
      title: '预算异常提醒',
      content: abnormalReason,
      userId: supervisorUserId,
      relatedId: req.params.id,
      relatedType: 'cooperation',
    });
  }
  
  res.json({ ...cooperation, isAbnormal, abnormalReason });
});

router.post('/:id/reject', (req, res) => {
  const { reason, supervisorUserId } = req.body;
  
  const coop = getById('cooperations', req.params.id);
  if (!coop) {
    res.status(404).json({ error: '合作不存在' });
    return;
  }
  
  const cooperation = update('cooperations', req.params.id, {
    status: 'rejected',
    rejectionReason: reason,
  });
  
  if (coop.businessUserId) {
    sendNotification({
      type: 'cooperation_rejected',
      title: '合作申请被拒绝',
      content: `${coop.influencerNickname}的合作申请被拒绝：${reason}`,
      userId: coop.businessUserId,
      relatedId: req.params.id,
      relatedType: 'cooperation',
    });
  }
  
  res.json(cooperation);
});

router.post('/:id/start', (req, res) => {
  const coop = getById('cooperations', req.params.id);
  if (!coop || coop.status !== 'approved') {
    res.status(400).json({ error: '只能开始已审批的合作' });
    return;
  }
  
  const cooperation = update('cooperations', req.params.id, {
    status: 'in_progress',
  });
  
  res.json(cooperation);
});

router.post('/:id/cancel', (req, res) => {
  const cooperation = update('cooperations', req.params.id, {
    status: 'cancelled',
  });
  
  res.json(cooperation);
});

router.delete('/:id', (req, res) => {
  const coop = getById('cooperations', req.params.id);
  if (!coop || coop.status !== 'draft') {
    res.status(400).json({ error: '只能删除草稿状态的合作' });
    return;
  }
  
  remove('cooperations', req.params.id);
  res.json({ success: true });
});

router.get('/stats/summary', (req, res) => {
  const { userId, role } = req.query;
  
  const baseFilters: Record<string, any> = {};
  
  if (role === 'business' && userId) {
    baseFilters.businessUserId = userId;
  }
  
  if (role === 'supervisor' && userId) {
    baseFilters.supervisorUserId = userId;
  }
  
  const total = count('cooperations', baseFilters);
  const draft = count('cooperations', { ...baseFilters, status: 'draft' });
  const pendingApproval = count('cooperations', { ...baseFilters, status: 'pending_approval' });
  const approved = count('cooperations', { ...baseFilters, status: 'approved' });
  const inProgress = count('cooperations', { ...baseFilters, status: 'in_progress' });
  const contentSubmitted = count('cooperations', { ...baseFilters, status: 'content_submitted' });
  const settling = count('cooperations', { ...baseFilters, status: 'settling' });
  const completed = count('cooperations', { ...baseFilters, status: 'completed' });
  const rejected = count('cooperations', { ...baseFilters, status: 'rejected' });
  const totalBudget = sum('cooperations', 'budget', { ...baseFilters, status: 'completed' });
  
  res.json({
    total,
    draft,
    pendingApproval,
    approved,
    inProgress,
    contentSubmitted,
    settling,
    completed,
    rejected,
    totalBudget,
  });
});
