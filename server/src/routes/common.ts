import { Router } from 'express';
import { create, query } from '../database/db.js';

export const router = Router();

router.get('/stores', (req, res) => {
  const { list: stores } = query('stores', { isActive: true }, { sortBy: 'name', sortOrder: 'asc' });
  res.json(stores);
});

router.post('/stores', (req, res) => {
  const { name, address, contact, phone } = req.body;
  
  const store = create('stores', {
    name,
    address: address || '',
    contact: contact || '',
    phone: phone || '',
    isActive: true,
  });
  
  res.status(201).json(store);
});

router.get('/projects', (req, res) => {
  const { category } = req.query;
  
  const filters: Record<string, any> = { isActive: true };
  
  if (category) {
    filters.category = category;
  }
  
  const { list: projects } = query('projects', filters, { sortBy: 'name', sortOrder: 'asc' });
  res.json(projects);
});

router.post('/projects', (req, res) => {
  const { name, category, price } = req.body;
  
  const project = create('projects', {
    name,
    category: category || '',
    price: price || 0,
    isActive: true,
  });
  
  res.status(201).json(project);
});

router.get('/platforms', (req, res) => {
  const platforms = [
    { value: '小红书', label: '小红书' },
    { value: '抖音', label: '抖音' },
    { value: '微博', label: '微博' },
    { value: '快手', label: '快手' },
    { value: 'B站', label: 'B站' },
    { value: '微信公众号', label: '微信公众号' },
  ];
  res.json(platforms);
});

router.get('/levels', (req, res) => {
  const levels = [
    { value: 'S', label: 'S级 - 头部达人' },
    { value: 'A', label: 'A级 - 腰部达人' },
    { value: 'B', label: 'B级 - 初级达人' },
    { value: 'C', label: 'C级 - 素人达人' },
  ];
  res.json(levels);
});

router.get('/roles', (req, res) => {
  const roles = [
    { value: 'business', label: '商务' },
    { value: 'supervisor', label: '主管' },
    { value: 'marketing', label: '市场' },
    { value: 'store', label: '门店' },
    { value: 'finance', label: '财务' },
  ];
  res.json(roles);
});

router.get('/dashboard/stats', (req, res) => {
  const { userId, role } = req.query;
  
  const coopFilters: Record<string, any> = {};
  
  if (role === 'business' && userId) {
    coopFilters.businessUserId = userId;
  }
  
  if (role === 'supervisor' && userId) {
    coopFilters.supervisorUserId = userId;
  }
  
  const { list: allCooperations } = query('cooperations', coopFilters);
  
  const totalCooperations = allCooperations.length;
  const pendingApproval = allCooperations.filter((c: any) => c.status === 'pending_approval').length;
  const inProgress = allCooperations.filter((c: any) => c.status === 'in_progress').length;
  const completed = allCooperations.filter((c: any) => c.status === 'completed').length;
  const totalBudget = allCooperations
    .filter((c: any) => c.status === 'completed')
    .reduce((sum: number, c: any) => sum + (c.budget || 0), 0);
  
  const coopIds = allCooperations.map((c: any) => c.id);
  
  let totalAppointments = 0;
  let totalVisits = 0;
  let totalTransactions = 0;
  let totalTransactionAmount = 0;
  
  if (coopIds.length > 0) {
    const { list: allPerformances } = query('performanceDailies', {
      cooperationId_in: coopIds,
    });
    
    totalAppointments = allPerformances.reduce((sum: number, p: any) => sum + (p.appointments || 0), 0);
    totalVisits = allPerformances.reduce((sum: number, p: any) => sum + (p.visits || 0), 0);
    totalTransactions = allPerformances.reduce((sum: number, p: any) => sum + (p.transactions || 0), 0);
    totalTransactionAmount = allPerformances.reduce((sum: number, p: any) => sum + (p.transactionAmount || 0), 0);
  }
  
  let unreadNotifications = 0;
  if (userId) {
    const { total: unreadCount } = query('notifications', {
      userId,
      isRead: false,
    });
    unreadNotifications = unreadCount;
  }
  
  let pendingCommissions = 0;
  const { list: pendingCommissionApprovals } = query('commissionApprovals', {
    overallStatus: 'pending',
  });
  
  if (coopIds.length > 0) {
    pendingCommissions = pendingCommissionApprovals.filter((ca: any) => 
      coopIds.includes(ca.cooperationId)
    ).length;
  } else {
    pendingCommissions = pendingCommissionApprovals.length;
  }
  
  res.json({
    totalCooperations,
    pendingApproval,
    inProgress,
    completed,
    totalBudget,
    totalAppointments,
    totalVisits,
    totalTransactions,
    totalTransactionAmount,
    unreadNotifications,
    pendingCommissions,
  });
});
