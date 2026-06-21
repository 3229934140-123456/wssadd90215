import { getAll, getById, create, update, remove, query, sum } from '../database/db.js';
import { Router } from 'express';

export const router = Router();

router.get('/', (req, res) => {
  const rules = query('contractRules', {}, { sortBy: 'level', sortOrder: 'asc' }).list;
  res.json(rules);
});

router.get('/:level', (req, res) => {
  const { list } = query('contractRules', { level: req.params.level });
  const rule = list[0];
  if (!rule) {
    res.status(404).json({ error: '规则不存在' });
    return;
  }
  res.json(rule);
});

router.post('/', (req, res) => {
  const { level, baseFee, visitReward, commissionRate, viralReward, viralThreshold, description } = req.body;
  
  const rule = create('contractRules', {
    level,
    baseFee,
    visitReward,
    commissionRate,
    viralReward,
    viralThreshold,
    description: description || '',
  });
  
  res.status(201).json(rule);
});

router.put('/:id', (req, res) => {
  const { baseFee, visitReward, commissionRate, viralReward, viralThreshold, description } = req.body;
  
  const rule = update('contractRules', req.params.id, {
    baseFee,
    visitReward,
    commissionRate,
    viralReward,
    viralThreshold,
    description: description || '',
  });
  
  if (!rule) {
    res.status(404).json({ error: '规则不存在' });
    return;
  }
  
  res.json(rule);
});

router.delete('/:id', (req, res) => {
  const success = remove('contractRules', req.params.id);
  if (!success) {
    res.status(404).json({ error: '规则不存在' });
    return;
  }
  res.json({ success: true });
});

router.post('/calculate/:cooperationId', (req, res) => {
  const { cooperationId } = req.params;
  
  const coop = getById('cooperations', cooperationId);
  if (!coop) {
    res.status(404).json({ error: '合作不存在' });
    return;
  }
  
  const { list: rules } = query('contractRules', { level: coop.influencerLevel });
  const rule = rules[0];
  if (!rule) {
    res.status(404).json({ error: '合同规则不存在' });
    return;
  }
  
  const totalVisits = sum('performanceDailies', 'visits', { cooperationId });
  const totalTransactions = sum('performanceDailies', 'transactions', { cooperationId });
  const totalAmount = sum('performanceDailies', 'transactionAmount', { cooperationId });
  
  let baseFee = 0;
  let visitReward = 0;
  let commission = 0;
  let viralReward = 0;
  
  if (coop.settlementMethod === 'base_fee' || coop.settlementMethod === 'base_plus_commission') {
    baseFee = rule.baseFee;
  }
  
  visitReward = totalVisits * rule.visitReward;
  
  if (coop.settlementMethod === 'commission' || coop.settlementMethod === 'base_plus_commission') {
    commission = totalAmount * rule.commissionRate;
  }
  
  const totalAmountBeforeDeduction = baseFee + visitReward + commission + viralReward;
  let isAbnormal = false;
  let abnormalReason = '';
  
  if (coop.budget && totalAmountBeforeDeduction > coop.budget * 1.2) {
    isAbnormal = true;
    abnormalReason = `预估佣金${totalAmountBeforeDeduction.toFixed(0)}元超过预算${coop.budget}元的120%`;
  }
  
  if (totalAmountBeforeDeduction > rule.baseFee * 3) {
    isAbnormal = true;
    abnormalReason = abnormalReason ? abnormalReason + '；' : '';
    abnormalReason += `预估佣金${totalAmountBeforeDeduction.toFixed(0)}元超过该等级基础费${rule.baseFee}元的3倍`;
  }
  
  res.json({
    baseFee,
    visitReward,
    commission,
    viralReward,
    totalVisits,
    totalTransactionAmount: totalAmount,
    totalAmount: totalAmountBeforeDeduction,
    rule,
    isAbnormal,
    abnormalReason,
  });
});
