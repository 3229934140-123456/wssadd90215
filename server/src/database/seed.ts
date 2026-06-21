import { v4 as uuidv4 } from 'uuid';
import { create, getAll, initDatabase } from './db.js';

export function seedDatabase() {
  initDatabase();

  const users = getAll('users');
  if (users.length > 0) {
    console.log('Database already seeded, skipping...');
    return;
  }

  const userList = [
    { id: uuidv4(), name: '张商务', role: 'business', avatar: '', department: '商务一部' },
    { id: uuidv4(), name: '李商务', role: 'business', avatar: '', department: '商务二部' },
    { id: uuidv4(), name: '王主管', role: 'supervisor', avatar: '', department: '商务管理部' },
    { id: uuidv4(), name: '赵市场', role: 'marketing', avatar: '', department: '市场部' },
    { id: uuidv4(), name: '钱店长', role: 'store', avatar: '', department: '朝阳门店' },
    { id: uuidv4(), name: '孙财务', role: 'finance', avatar: '', department: '财务部' },
  ];

  userList.forEach(u => create('users', u));
  const businessUserId = userList[0].id;
  const supervisorUserId = userList[2].id;
  const marketingUserId = userList[3].id;
  const storeUserId = userList[4].id;
  const financeUserId = userList[5].id;

  const influencerList = [
    { id: uuidv4(), nickname: '小美酱', platform: '小红书', level: 'S', followers: 500000, phone: '138****1234', wechat: 'wechat_001', bankAccount: '622848****1234', bankName: '招商银行', accountName: '小美酱', totalCooperations: 28, avgScore: 4.8 },
    { id: uuidv4(), nickname: '医美达人Lisa', platform: '抖音', level: 'S', followers: 1200000, phone: '138****5678', wechat: 'wechat_002', bankAccount: '622848****5678', bankName: '工商银行', accountName: 'Lisa', totalCooperations: 35, avgScore: 4.6 },
    { id: uuidv4(), nickname: '变美日记', platform: '小红书', level: 'A', followers: 180000, phone: '138****9012', wechat: 'wechat_003', bankAccount: '622848****9012', bankName: '建设银行', accountName: '变美日记', totalCooperations: 15, avgScore: 4.5 },
    { id: uuidv4(), nickname: '护肤小能手', platform: '微博', level: 'A', followers: 250000, phone: '138****3456', wechat: 'wechat_004', bankAccount: '622848****3456', bankName: '农业银行', accountName: '护肤小能手', totalCooperations: 20, avgScore: 4.3 },
    { id: uuidv4(), nickname: '氧气美女', platform: '抖音', level: 'B', followers: 80000, phone: '138****7890', wechat: 'wechat_005', bankAccount: '622848****7890', bankName: '中国银行', accountName: '氧气美女', totalCooperations: 8, avgScore: 4.2 },
    { id: uuidv4(), nickname: '精致猪猪女孩', platform: '小红书', level: 'C', followers: 30000, phone: '138****2345', wechat: 'wechat_006', bankAccount: '622848****2345', bankName: '招商银行', accountName: '精致猪猪女孩', totalCooperations: 3, avgScore: 4.0 },
  ];

  influencerList.forEach(i => create('influencers', i));

  const ruleList = [
    { id: uuidv4(), level: 'S', baseFee: 50000, visitReward: 500, commissionRate: 0.15, viralReward: 20000, viralThreshold: 500000, description: 'S级达人顶级合作' },
    { id: uuidv4(), level: 'A', baseFee: 20000, visitReward: 300, commissionRate: 0.12, viralReward: 10000, viralThreshold: 200000, description: 'A级达人优质合作' },
    { id: uuidv4(), level: 'B', baseFee: 8000, visitReward: 200, commissionRate: 0.10, viralReward: 5000, viralThreshold: 100000, description: 'B级达人标准合作' },
    { id: uuidv4(), level: 'C', baseFee: 3000, visitReward: 100, commissionRate: 0.08, viralReward: 2000, viralThreshold: 50000, description: 'C级达人入门合作' },
  ];

  ruleList.forEach(r => create('contractRules', r));

  const now = new Date().toISOString();
  const cooperationList = [
    {
      id: uuidv4(),
      influencerId: influencerList[0].id,
      influencerNickname: '小美酱',
      influencerLevel: 'S',
      platform: '小红书',
      businessUserId: businessUserId,
      businessUserName: '张商务',
      supervisorUserId: supervisorUserId,
      supervisorUserName: '王主管',
      quote: 58000,
      budget: 60000,
      settlementMethod: 'base_plus_commission',
      expectedStore: '朝阳门店',
      mainProject: '热玛吉',
      status: 'in_progress',
      remark: '',
      submittedAt: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString(),
      approvedAt: new Date(Date.now() - 6 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: uuidv4(),
      influencerId: influencerList[2].id,
      influencerNickname: '变美日记',
      influencerLevel: 'A',
      platform: '小红书',
      businessUserId: businessUserId,
      businessUserName: '张商务',
      supervisorUserId: supervisorUserId,
      supervisorUserName: '王主管',
      quote: 25000,
      budget: 28000,
      settlementMethod: 'commission',
      expectedStore: '国贸店',
      mainProject: '光子嫩肤',
      status: 'content_submitted',
      remark: '',
      submittedAt: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
      approvedAt: new Date(Date.now() - 9 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: uuidv4(),
      influencerId: influencerList[1].id,
      influencerNickname: '医美达人Lisa',
      influencerLevel: 'S',
      platform: '抖音',
      businessUserId: businessUserId,
      businessUserName: '张商务',
      supervisorUserId: null,
      supervisorUserName: null,
      quote: 80000,
      budget: null,
      settlementMethod: null,
      expectedStore: '三里屯店',
      mainProject: '玻尿酸填充',
      status: 'pending_approval',
      remark: '',
      submittedAt: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
      approvedAt: null,
    },
    {
      id: uuidv4(),
      influencerId: influencerList[4].id,
      influencerNickname: '氧气美女',
      influencerLevel: 'B',
      platform: '抖音',
      businessUserId: businessUserId,
      businessUserName: '张商务',
      supervisorUserId: supervisorUserId,
      supervisorUserName: '王主管',
      quote: 10000,
      budget: 12000,
      settlementMethod: 'base_fee',
      expectedStore: '望京店',
      mainProject: '水光针',
      status: 'settling',
      remark: '',
      submittedAt: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString(),
      approvedAt: new Date(Date.now() - 19 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: uuidv4(),
      influencerId: influencerList[3].id,
      influencerNickname: '护肤小能手',
      influencerLevel: 'A',
      platform: '微博',
      businessUserId: businessUserId,
      businessUserName: '张商务',
      supervisorUserId: supervisorUserId,
      supervisorUserName: '王主管',
      quote: 30000,
      budget: 35000,
      settlementMethod: 'base_plus_commission',
      expectedStore: '朝阳门店',
      mainProject: '热玛吉',
      status: 'completed',
      remark: '',
      submittedAt: new Date(Date.now() - 40 * 24 * 3600 * 1000).toISOString(),
      approvedAt: new Date(Date.now() - 39 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: uuidv4(),
      influencerId: influencerList[5].id,
      influencerNickname: '精致猪猪女孩',
      influencerLevel: 'C',
      platform: '小红书',
      businessUserId: businessUserId,
      businessUserName: '张商务',
      supervisorUserId: null,
      supervisorUserName: null,
      quote: 5000,
      budget: null,
      settlementMethod: null,
      expectedStore: '双井店',
      mainProject: '小气泡',
      status: 'draft',
      remark: '',
      submittedAt: null,
      approvedAt: null,
    },
  ];

  cooperationList.forEach(c => create('cooperations', c));

  const defaultPaymentInfo = JSON.stringify({
    bankName: '招商银行',
    bankAccount: '622848****1234',
    accountName: '测试账户',
  });

  const contentList = [
    {
      id: uuidv4(),
      cooperationId: cooperationList[0].id,
      title: '亲测热玛吉一个月效果反馈',
      link: 'https://xiaohongshu.com/discovery/item/123456',
      publishTime: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
      grassProject: '热玛吉',
      screenshotUrls: JSON.stringify(['https://example.com/screenshot1.jpg']),
      quoteUrls: JSON.stringify(['https://example.com/quote1.pdf']),
      paymentInfo: defaultPaymentInfo,
      status: 'approved',
      createdBy: businessUserId,
    },
    {
      id: uuidv4(),
      cooperationId: cooperationList[1].id,
      title: '光子嫩肤真香！我的皮肤变化记录',
      link: 'https://xiaohongshu.com/discovery/item/789012',
      publishTime: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
      grassProject: '光子嫩肤',
      screenshotUrls: JSON.stringify(['https://example.com/screenshot2.jpg']),
      quoteUrls: JSON.stringify(['https://example.com/quote2.pdf']),
      paymentInfo: defaultPaymentInfo,
      status: 'pending',
      createdBy: businessUserId,
    },
  ];

  contentList.forEach(c => create('contentRecords', c));

  for (let i = 0; i < 7; i++) {
    const date = new Date(Date.now() - i * 24 * 3600 * 1000);
    const dateStr = date.toISOString().split('T')[0];
    
    create('performanceDailies', {
      id: uuidv4(),
      cooperationId: cooperationList[0].id,
      influencerId: influencerList[0].id,
      date: dateStr,
      appointments: Math.floor(Math.random() * 5) + 2,
      visits: Math.floor(Math.random() * 3) + 1,
      transactions: Math.floor(Math.random() * 2) + 1,
      transactionAmount: Math.floor(Math.random() * 5000) + 2000,
      refunds: Math.random() > 0.7 ? 1 : 0,
      refundAmount: Math.random() > 0.7 ? Math.floor(Math.random() * 2000) + 500 : 0,
    });

    create('performanceDailies', {
      id: uuidv4(),
      cooperationId: cooperationList[1].id,
      influencerId: influencerList[2].id,
      date: dateStr,
      appointments: Math.floor(Math.random() * 3) + 1,
      visits: Math.floor(Math.random() * 2),
      transactions: Math.random() > 0.5 ? 1 : 0,
      transactionAmount: Math.random() > 0.5 ? Math.floor(Math.random() * 3000) + 1000 : 0,
      refunds: 0,
      refundAmount: 0,
    });
  }

  const orderList = [
    { cooperationId: cooperationList[0].id, influencerId: influencerList[0].id, orderNo: 'ORD20240115001', customerName: '王女士', customerPhone: '138****1234', projectName: '热玛吉全面部', amount: 29800, status: 'completed', storeName: '朝阳门店', attributionEvidence: '客户到店提及从小红书看到达人推荐', attributedBy: marketingUserId, attributedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString() },
    { cooperationId: cooperationList[0].id, influencerId: influencerList[0].id, orderNo: 'ORD20240115002', customerName: '李女士', customerPhone: '138****5678', projectName: '热玛吉眼部', amount: 12800, status: 'paid', storeName: '朝阳门店', attributionEvidence: '客户到店提及从小红书看到达人推荐', attributedBy: marketingUserId, attributedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString() },
    { cooperationId: cooperationList[0].id, influencerId: influencerList[0].id, orderNo: 'ORD20240116001', customerName: '张小姐', customerPhone: '138****9012', projectName: '热玛吉全面部+颈部', amount: 39800, status: 'pending', storeName: '朝阳门店', attributionEvidence: null, attributedBy: null, attributedAt: null },
    { cooperationId: cooperationList[1].id, influencerId: influencerList[2].id, orderNo: 'ORD20240114001', customerName: '陈女士', customerPhone: '138****3456', projectName: '光子嫩肤疗程', amount: 6800, status: 'completed', storeName: '国贸店', attributionEvidence: null, attributedBy: null, attributedAt: null },
  ];

  orderList.forEach((o) => {
    create('transactionOrders', {
      id: uuidv4(),
      ...o,
    });
  });

  const commissionList = [
    {
      id: uuidv4(),
      cooperationId: cooperationList[3].id,
      totalAmount: 8000,
      baseFee: 8000,
      visitReward: 0,
      commission: 0,
      viralReward: 0,
      deduction: 0,
      finalAmount: 8000,
      currentStep: 'finance',
      marketingStatus: 'approved',
      storeStatus: 'approved',
      financeStatus: 'pending',
      overallStatus: 'pending',
      paymentStatus: 'unpaid',
      isAbnormal: false,
      abnormalReason: null,
      marketingApprovedBy: marketingUserId,
      marketingApprovedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
      storeApprovedBy: storeUserId,
      storeApprovedAt: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
      financeApprovedBy: null,
      financeApprovedAt: null,
      paidAt: null,
      remark: '',
    },
    {
      id: uuidv4(),
      cooperationId: cooperationList[4].id,
      totalAmount: 35000,
      baseFee: 20000,
      visitReward: 3000,
      commission: 9000,
      viralReward: 3000,
      deduction: 0,
      finalAmount: 35000,
      currentStep: 'finance',
      marketingStatus: 'approved',
      storeStatus: 'approved',
      financeStatus: 'approved',
      overallStatus: 'approved',
      paymentStatus: 'paid',
      isAbnormal: false,
      abnormalReason: null,
      marketingApprovedBy: marketingUserId,
      marketingApprovedAt: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString(),
      storeApprovedBy: storeUserId,
      storeApprovedAt: new Date(Date.now() - 19 * 24 * 3600 * 1000).toISOString(),
      financeApprovedBy: financeUserId,
      financeApprovedAt: new Date(Date.now() - 18 * 24 * 3600 * 1000).toISOString(),
      paidAt: new Date(Date.now() - 17 * 24 * 3600 * 1000).toISOString(),
      remark: '',
    },
  ];

  commissionList.forEach(c => create('commissionApprovals', c));

  const notificationList = [
    { id: uuidv4(), type: 'cooperation_submitted', title: '新合作申请待审批', content: '医美达人Lisa提交了新的合作申请，报价80,000元', userId: supervisorUserId, relatedId: cooperationList[2].id, relatedType: 'cooperation', isRead: false },
    { id: uuidv4(), type: 'content_submitted', title: '内容待验收', content: '变美日记提交了新内容待验收', userId: marketingUserId, relatedId: contentList[1].id, relatedType: 'content', isRead: false },
    { id: uuidv4(), type: 'approval_pending', title: '佣金待审批', content: '氧气美女合作佣金8,000元待财务确认', userId: financeUserId, relatedId: commissionList[0].id, relatedType: 'commission', isRead: false },
    { id: uuidv4(), type: 'daily_performance', title: '每日业绩推送', content: '昨日新增预约5人，到店3人，成交2单', userId: businessUserId, relatedId: null, relatedType: null, isRead: true },
    { id: uuidv4(), type: 'commission_paid', title: '佣金已支付', content: '护肤小能手合作佣金35,000元已支付', userId: businessUserId, relatedId: commissionList[1].id, relatedType: 'commission', isRead: true },
  ];

  notificationList.forEach(n => create('notifications', n));

  const scoreList = [
    {
      id: uuidv4(),
      influencerId: influencerList[3].id,
      cooperationId: cooperationList[4].id,
      businessUserId,
      score: 4.5,
      comment: '内容质量不错，转化率超预期',
      dimensions: JSON.stringify({ contentQuality: 5, cooperationAttitude: 4, deliveryTimeliness: 5, conversionEffect: 4 }),
    },
  ];

  scoreList.forEach(s => create('influencerScores', s));

  const storeList = [
    { id: uuidv4(), name: '朝阳门店', address: '北京市朝阳区朝阳门外大街1号', contact: '钱店长', phone: '010-12345678', isActive: true },
    { id: uuidv4(), name: '国贸店', address: '北京市朝阳区国贸三期A座', contact: '周店长', phone: '010-87654321', isActive: true },
    { id: uuidv4(), name: '三里屯店', address: '北京市朝阳区三里屯太古里', contact: '吴店长', phone: '010-11112222', isActive: true },
    { id: uuidv4(), name: '望京店', address: '北京市朝阳区望京SOHO', contact: '郑店长', phone: '010-33334444', isActive: true },
    { id: uuidv4(), name: '双井店', address: '北京市朝阳区双井富力城', contact: '冯店长', phone: '010-55556666', isActive: true },
  ];

  storeList.forEach(s => create('stores', s));

  const projectList = [
    { id: uuidv4(), name: '热玛吉', category: '抗衰', price: 29800, isActive: true },
    { id: uuidv4(), name: '光子嫩肤', category: '嫩肤', price: 1980, isActive: true },
    { id: uuidv4(), name: '玻尿酸填充', category: '填充', price: 6800, isActive: true },
    { id: uuidv4(), name: '水光针', category: '补水', price: 1280, isActive: true },
    { id: uuidv4(), name: '小气泡', category: '清洁', price: 398, isActive: true },
    { id: uuidv4(), name: '肉毒素', category: '除皱', price: 3800, isActive: true },
    { id: uuidv4(), name: '皮秒', category: '祛斑', price: 5800, isActive: true },
    { id: uuidv4(), name: '热拉提', category: '紧致', price: 9800, isActive: true },
  ];

  projectList.forEach(p => create('projects', p));

  console.log('Database seeded successfully!');
  console.log('Users created:', userList.length);
  console.log('Influencers created:', influencerList.length);
  console.log('Cooperations created:', cooperationList.length);
}
