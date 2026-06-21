import { Router } from 'express';
import { getById, create, update, remove, query } from '../database/db.js';
import { sendNotification } from './notifications.js';

export const router = Router();

function normalizeContent(raw: any) {
  if (!raw) return raw;
  const c = { ...raw };

  if (typeof c.screenshotUrls === 'string') {
    try {
      c.screenshotUrls = JSON.parse(c.screenshotUrls);
    } catch {
      c.screenshotUrls = c.screenshotUrls ? [c.screenshotUrls] : [];
    }
  }
  if (!Array.isArray(c.screenshotUrls)) {
    c.screenshotUrls = c.screenshotUrls ? [String(c.screenshotUrls)] : [];
  }
  c.screenshotUrls = c.screenshotUrls.filter((s: any) => s && String(s).trim().length > 0).map((s: any) => String(s));

  if (typeof c.quoteUrls === 'string') {
    try {
      c.quoteUrls = JSON.parse(c.quoteUrls);
    } catch {
      c.quoteUrls = c.quoteUrls ? [c.quoteUrls] : [];
    }
  }
  if (!Array.isArray(c.quoteUrls)) {
    c.quoteUrls = c.quoteUrls ? [String(c.quoteUrls)] : [];
  }
  c.quoteUrls = c.quoteUrls.filter((s: any) => s && String(s).trim().length > 0).map((s: any) => String(s));

  if (typeof c.paymentInfo === 'string') {
    try {
      c.paymentInfo = JSON.parse(c.paymentInfo);
    } catch {
      c.paymentInfo = {};
    }
  }
  if (!c.paymentInfo || typeof c.paymentInfo !== 'object') {
    c.paymentInfo = {};
  }
  c.paymentInfo = {
    bankName: c.paymentInfo.bankName || raw.bankName || '',
    bankAccount: c.paymentInfo.bankAccount || raw.bankAccount || '',
    accountName: c.paymentInfo.accountName || raw.accountName || '',
  };

  if (typeof c.playCount !== 'number') {
    c.playCount = raw.playCount ? Number(raw.playCount) || 0 : 0;
  }
  if (typeof c.impressions !== 'number') {
    c.impressions = raw.impressions ? Number(raw.impressions) || 0 : 0;
  }

  return c;
}

router.get('/', (req, res) => {
  const { status, cooperationId, createdBy, page = 1, pageSize = 20 } = req.query;

  const filters: Record<string, any> = {};

  if (status) {
    filters.status = status;
  }

  if (cooperationId) {
    filters.cooperationId = cooperationId;
  }

  if (createdBy) {
    filters.createdBy = createdBy;
  }

  const result = query('contentRecords', filters, {
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: Number(page),
    pageSize: Number(pageSize),
  });

  res.json({
    list: result.list.map(normalizeContent),
    total: result.total,
    page: Number(page),
    pageSize: Number(pageSize),
  });
});

router.get('/:id', (req, res) => {
  const raw = getById('contentRecords', req.params.id);
  if (!raw) {
    res.status(404).json({ error: '内容记录不存在' });
    return;
  }

  res.json(normalizeContent(raw));
});

router.post('/', (req, res) => {
  const {
    cooperationId, title, link, publishTime, grassProject,
    screenshotUrls, quoteUrls, paymentInfo, createdBy, playCount, impressions
  } = req.body;

  const content = create('contentRecords', {
    cooperationId,
    title: title || '',
    link: link || '',
    publishTime: publishTime || '',
    grassProject: grassProject || '',
    screenshotUrls: Array.isArray(screenshotUrls) ? screenshotUrls : [],
    quoteUrls: Array.isArray(quoteUrls) ? quoteUrls : [],
    paymentInfo: paymentInfo || {},
    playCount: Number(playCount) || 0,
    impressions: Number(impressions) || 0,
    createdBy,
    status: 'pending',
  });

  res.status(201).json(normalizeContent(content));
});

router.put('/:id', (req, res) => {
  const { title, link, publishTime, grassProject, screenshotUrls, quoteUrls, paymentInfo, playCount, impressions } = req.body;

  const existing = getById('contentRecords', req.params.id);
  if (!existing) {
    res.status(404).json({ error: '内容记录不存在' });
    return;
  }

  const updates: Record<string, any> = {};
  if (title !== undefined) updates.title = title;
  if (link !== undefined) updates.link = link || '';
  if (publishTime !== undefined) updates.publishTime = publishTime || '';
  if (grassProject !== undefined) updates.grassProject = grassProject || '';
  if (screenshotUrls !== undefined) updates.screenshotUrls = Array.isArray(screenshotUrls) ? screenshotUrls : [];
  if (quoteUrls !== undefined) updates.quoteUrls = Array.isArray(quoteUrls) ? quoteUrls : [];
  if (paymentInfo !== undefined) updates.paymentInfo = paymentInfo || {};
  if (playCount !== undefined) updates.playCount = Number(playCount) || 0;
  if (impressions !== undefined) updates.impressions = Number(impressions) || 0;

  const content = update('contentRecords', req.params.id, updates);

  res.json(normalizeContent(content));
});

router.post('/:id/stats', (req, res) => {
  const { playCount, impressions } = req.body;

  const existing = getById('contentRecords', req.params.id);
  if (!existing) {
    res.status(404).json({ error: '内容记录不存在' });
    return;
  }

  const content = update('contentRecords', req.params.id, {
    playCount: Number(playCount) || existing.playCount || 0,
    impressions: Number(impressions) || existing.impressions || 0,
  });

  res.json(normalizeContent(content));
});

router.post('/:id/submit', (req, res) => {
  const { cooperationId } = req.body;

  const content = update('contentRecords', req.params.id, {
    status: 'pending',
  });

  update('cooperations', cooperationId, {
    status: 'content_submitted',
  });

  const { list: marketingUsers } = query('users', { role: 'marketing' });

  marketingUsers.forEach((u: any) => {
    sendNotification({
      type: 'content_submitted',
      title: '内容待验收',
      content: '达人提交了新内容待验收',
      userId: u.id,
      relatedId: req.params.id,
      relatedType: 'content',
    });
  });

  res.json(normalizeContent(content));
});

router.post('/:id/approve', (req, res) => {
  const { reviewerUserId, reviewRemark, cooperationId } = req.body;

  const content = update('contentRecords', req.params.id, {
    status: 'approved',
    reviewerUserId,
    reviewRemark: reviewRemark || '',
    reviewedAt: new Date().toISOString(),
  });

  update('cooperations', cooperationId, {
    status: 'content_approved',
  });

  const coop = getById('cooperations', cooperationId);

  if (coop && coop.businessUserId) {
    sendNotification({
      type: 'content_approved',
      title: '内容已通过验收',
      content: `达人${coop.influencerNickname}的内容已通过验收`,
      userId: coop.businessUserId,
      relatedId: req.params.id,
      relatedType: 'content',
    });
  }

  res.json(normalizeContent(content));
});

router.post('/:id/reject', (req, res) => {
  const { reviewerUserId, reviewRemark, cooperationId } = req.body;

  const content = update('contentRecords', req.params.id, {
    status: 'rejected',
    reviewerUserId,
    reviewRemark: reviewRemark || '',
    reviewedAt: new Date().toISOString(),
  });

  const coop = getById('cooperations', cooperationId);

  if (coop && coop.businessUserId) {
    sendNotification({
      type: 'content_rejected',
      title: '内容未通过验收',
      content: `达人${coop.influencerNickname}的内容未通过：${reviewRemark}`,
      userId: coop.businessUserId,
      relatedId: req.params.id,
      relatedType: 'content',
    });
  }

  res.json(normalizeContent(content));
});

router.delete('/:id', (req, res) => {
  const success = remove('contentRecords', req.params.id);
  res.json({ success });
});
