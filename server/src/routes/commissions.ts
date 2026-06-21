import { v4 as uuidv4 } from 'uuid';
import { Router } from 'express';
import { getById, create, update, query } from '../database/db.js';
import { sendNotification } from './notifications.js';
import dayjs from 'dayjs';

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
      businessUserId: coop?.businessUserId || '',
      mainProject: coop?.mainProject || '',
      expectedStore: coop?.expectedStore || '',
    };
  });
}

function computeViralReward(cooperationId: string) {
  const coop = getById('cooperations', cooperationId);
  if (!coop) return { triggered: false, reward: 0, reason: '合作不存在', threshold: 0, actual: 0 };

  const rule = query('contractRules', { level: coop.influencerLevel }).list[0];
  const reward = rule?.viralReward || 0;
  const threshold = rule?.viralThreshold || 0;

  const contents = query('contentRecords', { cooperationId }).list;
  let playCount = 0;
  let impressions = 0;
  for (const c of contents) {
    playCount += Number(c.playCount) || 0;
    impressions += Number(c.impressions) || 0;
  }
  const actual = Math.max(playCount, impressions);

  if (threshold <= 0) {
    return { triggered: false, reward: 0, reason: '该等级未设置爆单奖励阈值', threshold: 0, actual };
  }
  if (actual <= 0) {
    return {
      triggered: false,
      reward: 0,
      reason: `尚未补充播放/曝光数据，阈值${threshold.toLocaleString()}，暂未达到`,
      threshold,
      actual,
    };
  }
  if (actual >= threshold) {
    return {
      triggered: true,
      reward,
      reason: `播放/曝光量共${actual.toLocaleString()}，达到阈值${threshold.toLocaleString()}，触发爆单奖励¥${reward.toLocaleString()}`,
      threshold,
      actual,
    };
  }
  return {
    triggered: false,
    reward: 0,
    reason: `播放/曝光量共${actual.toLocaleString()}，未达阈值${threshold.toLocaleString()}，差${(threshold - actual).toLocaleString()}`,
    threshold,
    actual,
  };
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
    businessUserId: coop?.businessUserId || '',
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
    businessUserId: coop?.businessUserId || '',
    mainProject: coop?.mainProject || '',
    expectedStore: coop?.expectedStore || '',
  });
});

router.post('/viral-preview', (req, res) => {
  const { cooperationId } = req.body;
  const result = computeViralReward(cooperationId);
  res.json(result);
});

router.post('/', (req, res) => {
  const {
    cooperationId, baseFee, visitReward, commission, viralReward, deduction, finalAmount,
    isAbnormal, abnormalReason,
  } = req.body;

  const id = uuidv4();

  const viral = computeViralReward(cooperationId);
  const actualViralReward = viral.triggered ? viral.reward : 0;
  const actualBase = Number(baseFee) || 0;
  const actualVisit = Number(visitReward) || 0;
  const actualCommission = Number(commission) || 0;
  const actualDeduction = Number(deduction) || 0;

  const totalAmount = actualBase + actualVisit + actualCommission + actualViralReward - actualDeduction;
  const actualFinal = Number(finalAmount) || totalAmount;

  const approval = create('commissionApprovals', {
    id,
    cooperationId,
    totalAmount,
    baseFee: actualBase,
    visitReward: actualVisit,
    commission: actualCommission,
    viralReward: actualViralReward,
    viralRewardTriggered: viral.triggered,
    viralRewardReason: viral.reason,
    deduction: actualDeduction,
    finalAmount: actualFinal,
    isAbnormal: isAbnormal || false,
    abnormalReason: abnormalReason || '',
    currentStep: 'marketing',
    overallStatus: 'pending',
    marketingStatus: 'pending',
    storeStatus: 'pending',
    financeStatus: 'pending',
    paymentStatus: 'unpaid',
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
      content: `新的佣金审批待市场确认，金额${actualFinal.toLocaleString()}元${viral.triggered ? '（含爆单奖励）' : ''}`,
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
      title: '佣金已通过审批',
      content: `达人${coop.influencerNickname}的佣金¥${approval.finalAmount.toLocaleString()}已通过财务审批，正在安排付款`,
      userId: coop.businessUserId,
      relatedId: approval.id,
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
  const { paymentVoucher, paymentRemark, paidAmount } = req.body;

  const approval = getById('commissionApprovals', req.params.id);
  if (!approval) {
    res.status(404).json({ error: '佣金审批不存在' });
    return;
  }

  const paymentTime = new Date().toISOString();
  const actualPaid = Number(paidAmount) || approval.finalAmount || 0;

  const updated = update('commissionApprovals', req.params.id, {
    paymentStatus: 'paid',
    paymentTime,
    paymentVoucher: paymentVoucher || '',
    paymentRemark: paymentRemark || '',
    paidAmount: actualPaid,
    overallStatus: 'paid',
  });

  if (approval.cooperationId) {
    update('cooperations', approval.cooperationId, {
      status: 'completed',
    });
  }

  const coop = approval.cooperationId ? getById('cooperations', approval.cooperationId) : null;

  if (coop && coop.businessUserId) {
    const timeText = dayjs(paymentTime).format('YYYY-MM-DD HH:mm');
    let msgText = `达人${coop.influencerNickname}的佣金已于${timeText}完成付款，实付¥${actualPaid.toLocaleString()}`;
    if (paymentRemark) msgText += `，备注：${paymentRemark}`;
    sendNotification({
      type: 'commission_paid',
      title: '佣金已付款',
      content: msgText,
      userId: coop.businessUserId,
      relatedId: req.params.id,
      relatedType: 'commission',
    });
  }

  res.json(updated);
});

router.put('/:id', (req, res) => {
  const { baseFee, visitReward, commission, viralReward, deduction, finalAmount } = req.body;

  const totalAmount = (Number(baseFee) || 0) + (Number(visitReward) || 0) + (Number(commission) || 0) + (Number(viralReward) || 0) - (Number(deduction) || 0);

  const updated = update('commissionApprovals', req.params.id, {
    totalAmount,
    baseFee: Number(baseFee) || 0,
    visitReward: Number(visitReward) || 0,
    commission: Number(commission) || 0,
    viralReward: Number(viralReward) || 0,
    deduction: Number(deduction) || 0,
    finalAmount: Number(finalAmount) || totalAmount,
  });

  res.json(updated);
});
