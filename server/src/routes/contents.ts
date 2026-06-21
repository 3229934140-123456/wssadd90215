import { Router } from 'express';
import { getById, create, update, remove, query } from '../database/db.js';
import { sendNotification } from './notifications.js';

export const router = Router();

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
  
  const { list, total } = query('contentRecords', filters, {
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
  const content = getById('contentRecords', req.params.id);
  if (!content) {
    res.status(404).json({ error: '内容记录不存在' });
    return;
  }
  
  res.json(content);
});

router.post('/', (req, res) => {
  const {
    cooperationId, title, link, publishTime, grassProject,
    screenshotUrls, quoteUrls, paymentInfo, createdBy
  } = req.body;
  
  const content = create('contentRecords', {
    cooperationId,
    title,
    link: link || '',
    publishTime: publishTime || '',
    grassProject: grassProject || '',
    screenshotUrls: screenshotUrls || [],
    quoteUrls: quoteUrls || [],
    paymentInfo: paymentInfo || {},
    createdBy,
    status: 'draft',
  });
  
  res.status(201).json(content);
});

router.put('/:id', (req, res) => {
  const { title, link, publishTime, grassProject, screenshotUrls, quoteUrls, paymentInfo } = req.body;
  
  const existing = getById('contentRecords', req.params.id);
  if (!existing) {
    res.status(404).json({ error: '内容记录不存在' });
    return;
  }
  
  if (existing.status !== 'pending') {
    res.status(400).json({ error: '只有待审核状态的内容才能编辑' });
    return;
  }
  
  const content = update('contentRecords', req.params.id, {
    title,
    link: link || '',
    publishTime: publishTime || '',
    grassProject: grassProject || '',
    screenshotUrls: screenshotUrls || [],
    quoteUrls: quoteUrls || [],
    paymentInfo: paymentInfo || {},
  });
  
  res.json(content);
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
  
  res.json(content);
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
  
  res.json(content);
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
  
  res.json(content);
});

router.delete('/:id', (req, res) => {
  const success = remove('contentRecords', req.params.id);
  res.json({ success });
});
