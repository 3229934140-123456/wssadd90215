import { Router } from 'express';
import { getById, create, update, remove, query } from '../database/db.js';

export const router = Router();

router.get('/', (req, res) => {
  const { level, platform, keyword, page = 1, pageSize = 20 } = req.query;
  
  const filters: Record<string, any> = {};
  
  if (level) {
    filters.level = level;
  }
  
  if (platform) {
    filters.platform = platform;
  }
  
  if (keyword) {
    filters['keyword_or__nickname__wechat'] = keyword;
  }
  
  const { list, total } = query('influencers', filters, {
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: Number(page),
    pageSize: Number(pageSize),
  });
  
  res.json({
    list,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
  });
});

router.get('/:id', (req, res) => {
  const influencer = getById('influencers', req.params.id);
  if (!influencer) {
    res.status(404).json({ error: '达人不存在' });
    return;
  }
  
  const { list: cooperationsRaw } = query('cooperations', { influencerId: req.params.id }, {
    sortBy: 'createdAt',
    sortOrder: 'desc',
    pageSize: 10,
  });
  
  const cooperations = cooperationsRaw.map((coop: any) => {
    const { total: performanceDays } = query('performanceDailies', { cooperationId: coop.id });
    return { ...coop, performanceDays };
  });
  
  const { list: scoresRaw } = query('influencerScores', { influencerId: req.params.id }, {
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  
  const scores = scoresRaw.map((score: any) => {
    const user = getById('users', score.businessUserId);
    return { ...score, businessUserName: user?.name || null };
  });
  
  res.json({
    ...influencer,
    cooperations,
    scores,
  });
});

router.post('/', (req, res) => {
  const { nickname, platform, level, followers, phone, wechat, bankAccount, bankName, accountName } = req.body;
  
  const influencer = create('influencers', {
    nickname,
    platform,
    level,
    followers: followers || 0,
    phone: phone || '',
    wechat: wechat || '',
    bankAccount: bankAccount || '',
    bankName: bankName || '',
    accountName: accountName || '',
    avgScore: 0,
    totalCooperations: 0,
  });
  
  res.status(201).json(influencer);
});

router.put('/:id', (req, res) => {
  const { nickname, platform, level, followers, phone, wechat, bankAccount, bankName, accountName } = req.body;
  
  const influencer = update('influencers', req.params.id, {
    nickname,
    platform,
    level,
    followers,
    phone,
    wechat,
    bankAccount,
    bankName,
    accountName,
  });
  
  if (!influencer) {
    res.status(404).json({ error: '达人不存在' });
    return;
  }
  
  res.json(influencer);
});

router.delete('/:id', (req, res) => {
  const success = remove('influencers', req.params.id);
  res.json({ success });
});

router.post('/:id/score', (req, res) => {
  const { cooperationId, businessUserId, score, comment, dimensions } = req.body;
  
  let scoreId: string;
  
  const existingScores = query('influencerScores', {
    influencerId: req.params.id,
    cooperationId,
    businessUserId,
  });
  
  if (existingScores.total > 0) {
    const existing = existingScores.list[0];
    scoreId = existing.id;
    update('influencerScores', existing.id, {
      score,
      comment: comment || '',
      dimensions: dimensions || {},
    });
  } else {
    const newScore = create('influencerScores', {
      influencerId: req.params.id,
      cooperationId,
      businessUserId,
      score,
      comment: comment || '',
      dimensions: dimensions || {},
    });
    scoreId = newScore.id;
  }
  
  const { list: allScores } = query('influencerScores', { influencerId: req.params.id });
  const avgScore = allScores.length > 0 
    ? allScores.reduce((sum: number, s: any) => sum + s.score, 0) / allScores.length 
    : 0;
  
  update('influencers', req.params.id, {
    avgScore,
    totalCooperations: allScores.length,
  });
  
  res.json({ success: true, id: scoreId });
});
