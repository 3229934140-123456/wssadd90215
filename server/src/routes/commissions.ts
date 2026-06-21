import { v4 as uuidv4 } from 'uuid';
import { Router } from 'express';
import { getById, create, update, query } from '../database/db.js';
import { sendNotification } from './notifications.js';

export const router = Router();

function mergeCooperationInfo(approvals: any[]) {
  const coopIds = approvals.map(a => a.cooperationId).filter(Boolean);
  const coops = query('cooperations', { id_in: coopIds }).list;
  const coopMap = new Map(coops.map(c => [c.id, c]));
  
  return approvals.map(approval => {
    const coop = coopMap.get(approval.cooperationId);
    return {
      ...approval,
      influencerNickname: coop?.influencerNickname || '',
      businessUserName: coop?.businessUserName || '',
      mainProject: coop?.mainProject || '',
      expectedStore: coop?.expectedStore || '',
    };
  });
}

router.get('/', (req, res) => {
  const { overallStatus, currentStep, isAbnormal, page = 1, pageSize = 20 } = req.query;
  
  const filters: Record<string, any> = {};
  
  if (overallStatus) {
    filters.overallStatus = overallStatus;
  }
  
  if (currentStep) {
    filters.currentStep = currentStep;
  }
  
  if (isAbnormal !== undefined && isAbnormal !== '') {
    filters.isAbnormal = isAbnormal === 'true';
  }
  
  const result = query('commissionApprovals', filters, {
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: Number(page),
    pageSize: Number(pageSize),
  });
  
  const listWithCoop = mergeCooperationInfo(result.list);
  
  res.json({
    list: listWithCoop,
    total: result.total,
    page: Number(page),
    pageSize: Number(pageSize),
  });
});

router.get('/:id', (req, res) => {
  const approval = getById('commissionApprovals', req.params.id);
  
  if (!approval) {
    res.status(404).json({ error: '佣金审批不存在' });
    return;
  }
  
  const coop = approval.cooperationId ? getById('cooperations', approval.cooperationId) : null;
  
  res.json({
    ...approval,
    influencerNickname: coop?.influencerNickname || '',
    businessUserName: coop?.businessUserName || '',
    mainProject: coop?.mainProject || '',
    expectedStore: coop?.expectedStore || '',
  });
});

router.get('/cooperation/:cooperationId', (req, res) => {
  const approval = query('commissionApprovals', { cooperationId: req.params.cooperationId }).list[0];
  
  if (!approval) {
    res.json(null);
    return;
  }
  
  const coop = getById('cooperations', req.params.cooperationId);
  
  res.json({
    ...approval,
    influencerNickname: coop?.influencerNickname || '',
    businessUserName: coop?.businessUserName || '',
    mainProject: coop?.mainProject || '',
    expectedStore: coop?.expectedStore || '',
  });
});

router.post('/', (req, res) => {
  const { cooperationId, baseFee, visitReward, commission, viralReward, deduction, finalAmount, isAbnormal, abnormalReason } = req.body;
  
  const id = uuidv4();
  
  const totalAmount = baseFee + visitReward + commission + viralReward - deduction;
  
  const approval = create('commissionApprovals', {
    id,
    cooperationId,
    totalAmount,
    baseFee,
    visitReward,
    commission,
    viralReward,
    deduction,
    finalAmount,
    isAbnormal: isAbnormal || false,
    abnormalReason: abnormalReason || '',
    currentStep: 'marketing',
    overallStatus: 'pending',
    marketingStatus: 'pending',
    storeStatus: 'pending',
    financeStatus: 'pending',
  });
  
  if (cooperationId) {
    update('cooperations', cooperationId, {
      status: 'settling',
    });
  }
  
  const marketingUsers = query('users', { role: 'marketing' }).list;
  
  marketingUsers.forEach((u: any) => {
    sendNotification({
      type: 'approval_pending',
      title: '佣金待审批',
      content: `新的佣金审批待市场确认，金额${finalAmount.toLocaleString()}元`,
      userId: u.id,
      relatedId: id,
      relatedType: 'commission',
    });
  });
  
  res.status(201).json(approval);
});

router.post('/:id/approve/marketing', (req, res) => {
  const { userId, remark } = req.body;
  
  const approval = getById('commissionApprovals', req.params.id);
  if (!approval) {
    res.status(404).json({ error: '佣金审批不存在' });
    return;
  }
  
  const updated = update('commissionApprovals', req.params.id, {
    marketingStatus: 'approved',
    marketingUserId: userId,
    marketingRemark: remark || '',
    marketingAt: new Date().toISOString(),
    currentStep: 'store',
  });
  
  const storeUsers = query('users', { role: 'store' }).list;
  
  storeUsers.forEach((u: any) => {
    sendNotification({
      type: 'approval_pending',
      title: '佣金待审批',
      content: `佣金审批待门店确认，金额${approval.finalAmount.toLocaleString()}元`,
      userId: u.id,
      relatedId: req.params.id,
      relatedType: 'commission',
    });
  });
  
  res.json(updated);
});

router.post('/:id/approve/store', (req, res) => {
  const { userId, remark } = req.body;
  
  const approval = getById('commissionApprovals', req.params.id);
  if (!approval) {
    res.status(404).json({ error: '佣金审批不存在' });
    return;
  }
  
  const updated = update('commissionApprovals', req.params.id, {
    storeStatus: 'approved',
    storeUserId: userId,
    storeRemark: remark || '',
    storeAt: new Date().toISOString(),
    currentStep: 'finance',
  });
  
  const financeUsers = query('users', { role: 'finance' }).list;
  
  financeUsers.forEach((u: any) => {
    sendNotification({
      type: 'approval_pending',
      title: '佣金待审批',
      content: `佣金审批待财务确认，金额${approval.finalAmount.toLocaleString()}元`,
      userId: u.id,
      relatedId: req.params.id,
      relatedType: 'commission',
    });
  });
  
  res.json(updated);
});

router.post('/:id/approve/finance', (req, res) => {
  const { userId, remark } = req.body;
  
  const approval = getById('commissionApprovals', req.params.id);
  if (!approval) {
    res.status(404).json({ error: '佣金审批不存在' });
    return;
  }
  
  const updated = update('commissionApprovals', req.params.id, {
    financeStatus: 'approved',
    financeUserId: userId,
    financeRemark: remark || '',
    financeAt: new Date().toISOString(),
    overallStatus: 'approved',
    paymentStatus: 'processing',
  });
  
  const coop = approval.cooperationId ? getById('cooperations', approval.cooperationId) : null;
  
  if (coop && coop.businessUserId) {
    sendNotification({
      type: 'commission_paid',
      title: '佣金已审批通过',
      content: `达人${coop.influencerNickname}的佣金${approval.finalAmount.toLocaleString()}元已通过审批，等待付款`,
      userId: coop.businessUserId,
      relatedId: req.params.id,
      relatedType: 'commission',
    });
  }
  
  res.json(updated);
});

router.post('/:id/reject', (req, res) => {
  const { userId, remark, step } = req.body;
  
  const approval = getById('commissionApprovals', req.params.id);
  if (!approval) {
    res.status(404).json({ error: '佣金审批不存在' });
    return;
  }
  
  const updates: Record<string, any> = {
    overallStatus: 'rejected',
  };
  
  if (step === 'marketing') {
    updates.marketingStatus = 'rejected';
    updates.marketingUserId = userId;
    updates.marketingRemark = remark || '';
    updates.marketingAt = new Date().toISOString();
  } else if (step === 'store') {
    updates.storeStatus = 'rejected';
    updates.storeUserId = userId;
    updates.storeRemark = remark || '';
    updates.storeAt = new Date().toISOString();
  } else if (step === 'finance') {
    updates.financeStatus = 'rejected';
    updates.financeUserId = userId;
    updates.financeRemark = remark || '';
    updates.financeAt = new Date().toISOString();
  }
  
  const updated = update('commissionApprovals', req.params.id, updates);
  
  const coop = approval.cooperationId ? getById('cooperations', approval.cooperationId) : null;
  
  if (coop && coop.businessUserId) {
    sendNotification({
      type: 'commission_rejected',
      title: '佣金审批未通过',
      content: `达人${coop.influencerNickname}的佣金审批未通过：${remark}`,
      userId: coop.businessUserId,
      relatedId: req.params.id,
      relatedType: 'commission',
    });
  }
  
  res.json(updated);
});

router.post('/:id/pay', (req, res) => {
  const { paymentVoucher } = req.body;
  
  const approval = getById('commissionApprovals', req.params.id);
  if (!approval) {
    res.status(404).json({ error: '佣金审批不存在' });
    return;
  }
  
  const updated = update('commissionApprovals', req.params.id, {
    paymentStatus: 'paid',
    paymentTime: new Date().toISOString(),
    paymentVoucher: paymentVoucher || '',
  });
  
  if (approval.cooperationId) {
    update('cooperations', approval.cooperationId, {
      status: 'completed',
    });
  }
  
  const coop = approval.cooperationId ? getById('cooperations', approval.cooperationId) : null;
  
  if (coop && coop.businessUserId) {
    sendNotification({
      type: 'commission_paid',
      title: '佣金已支付',
      content: `达人${coop.influencerNickname}的佣金${approval.finalAmount.toLocaleString()}元已支付`,
      userId: coop.businessUserId,
      relatedId: req.params.id,
      relatedType: 'commission',
    });
  }
  
  res.json(updated);
});

router.put('/:id', (req, res) => {
  const { baseFee, visitReward, commission, viralReward, deduction, finalAmount } = req.body;
  
  const totalAmount = baseFee + visitReward + commission + viralReward - deduction;
  
  const updated = update('commissionApprovals', req.params.id, {
    totalAmount,
    baseFee,
    visitReward,
    commission,
    viralReward,
    deduction,
    finalAmount,
  });
  
  res.json(updated);
});
