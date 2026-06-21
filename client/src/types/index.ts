export type UserRole = 'business' | 'supervisor' | 'marketing' | 'store' | 'finance';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar?: string;
  wechatUserId?: string;
  department?: string;
}

export type InfluencerLevel = 'S' | 'A' | 'B' | 'C';

export interface Influencer {
  id: string;
  nickname: string;
  platform: string;
  level: InfluencerLevel;
  followers: number;
  avatar?: string;
  phone?: string;
  wechat?: string;
  bankAccount?: string;
  bankName?: string;
  accountName?: string;
  totalCooperations: number;
  avgScore: number;
  createdAt: string;
  updatedAt: string;
  cooperations?: Cooperation[];
  scores?: InfluencerScore[];
}

export type CooperationStatus = 
  | 'draft' 
  | 'pending_approval' 
  | 'approved' 
  | 'rejected' 
  | 'in_progress' 
  | 'content_submitted'
  | 'content_approved'
  | 'settling'
  | 'completed'
  | 'cancelled';

export type SettlementMethod = 'base_fee' | 'commission' | 'base_plus_commission';

export interface Cooperation {
  id: string;
  influencerId: string;
  influencerNickname: string;
  influencerLevel: InfluencerLevel;
  platform: string;
  businessUserId: string;
  businessUserName: string;
  supervisorUserId?: string;
  supervisorUserName?: string;
  quote: number;
  budget?: number;
  settlementMethod?: SettlementMethod;
  expectedStore: string;
  mainProject: string;
  status: CooperationStatus;
  remark?: string;
  rejectionReason?: string;
  submittedAt?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
  contents?: ContentRecord[];
  commission?: CommissionApproval;
  performance?: PerformanceDaily[];
  orders?: TransactionOrder[];
}

export interface ContractRule {
  id: string;
  level: InfluencerLevel;
  baseFee: number;
  visitReward: number;
  commissionRate: number;
  viralReward: number;
  viralThreshold: number;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export type ContentStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentInfo {
  bankName: string;
  bankAccount: string;
  accountName: string;
}

export interface ContentRecord {
  id: string;
  cooperationId: string;
  title: string;
  link: string;
  publishTime: string;
  grassProject: string;
  screenshotUrls: string[];
  quoteUrls: string[];
  paymentInfo: PaymentInfo;
  playCount?: number;
  impressions?: number;
  status: ContentStatus;
  reviewerUserId?: string;
  reviewRemark?: string;
  reviewedAt?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PerformanceDaily {
  id: string;
  cooperationId: string;
  influencerId: string;
  date: string;
  appointments: number;
  visits: number;
  transactions: number;
  transactionAmount: number;
  refunds: number;
  refundAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionOrder {
  id: string;
  cooperationId?: string;
  influencerId?: string;
  orderNo: string;
  customerName?: string;
  customerPhone?: string;
  projectName?: string;
  amount: number;
  status: 'pending' | 'paid' | 'completed' | 'refunded';
  storeName?: string;
  attributionEvidence?: string;
  attributedBy?: string;
  attributedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type ApprovalStep = 'marketing' | 'store' | 'finance';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface CommissionApproval {
  id: string;
  cooperationId: string;
  totalAmount: number;
  baseFee: number;
  visitReward: number;
  commission: number;
  viralReward: number;
  viralRewardTriggered?: boolean;
  viralRewardReason?: string;
  deduction: number;
  finalAmount: number;
  currentStep: ApprovalStep;
  marketingStatus: ApprovalStatus;
  marketingUserId?: string;
  marketingRemark?: string;
  marketingAt?: string;
  storeStatus: ApprovalStatus;
  storeUserId?: string;
  storeRemark?: string;
  storeAt?: string;
  financeStatus: ApprovalStatus;
  financeUserId?: string;
  financeRemark?: string;
  financeAt?: string;
  overallStatus: 'pending' | 'approved' | 'rejected' | 'paid';
  paymentStatus: 'unpaid' | 'processing' | 'paid' | 'failed';
  paymentTime?: string;
  paymentVoucher?: string;
  paymentRemark?: string;
  paidAmount?: number;
  isAbnormal: boolean;
  abnormalReason?: string;
  createdAt: string;
  updatedAt: string;
  influencerNickname?: string;
  businessUserName?: string;
  mainProject?: string;
  expectedStore?: string;
}

export type NotificationType = 
  | 'cooperation_submitted'
  | 'cooperation_approved'
  | 'cooperation_rejected'
  | 'content_submitted'
  | 'content_approved'
  | 'content_rejected'
  | 'budget_warning'
  | 'commission_warning'
  | 'commission_paid'
  | 'daily_performance'
  | 'approval_pending';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  content: string;
  userId: string;
  relatedId?: string;
  relatedType?: string;
  isRead: number | boolean;
  createdAt: string;
}

export interface InfluencerScore {
  id: string;
  influencerId: string;
  cooperationId: string;
  businessUserId: string;
  businessUserName?: string;
  score: number;
  comment?: string;
  dimensions?: {
    contentQuality: number;
    cooperationAttitude: number;
    deliveryTimeliness: number;
    conversionEffect: number;
  };
  createdAt: string;
}

export interface Store {
  id: string;
  name: string;
  address?: string;
  contact?: string;
  phone?: string;
  isActive: boolean;
}

export interface Project {
  id: string;
  name: string;
  category?: string;
  price?: number;
  isActive: boolean;
}

export interface PageResult<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}
