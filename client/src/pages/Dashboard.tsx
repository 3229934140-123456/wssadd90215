import React, { useEffect, useState } from 'react';
import { Row, Col, Card, List, Tag, Button, Space, Statistic, Typography } from 'antd';
import {
  FileTextOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  TrophyOutlined,
  BellOutlined,
  TeamOutlined,
  DollarOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useUserStore } from '../store/userStore';
import { cooperationApi } from '../api/cooperation';
import { notificationApi } from '../api/notification';
import { performanceApi } from '../api/performance';
import dayjs from 'dayjs';
import type { Cooperation, Notification } from '../types';

const { Title, Text } = Typography;

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useUserStore();
  const [stats, setStats] = useState<any>({});
  const [recentCooperations, setRecentCooperations] = useState<Cooperation[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [perfSummary, setPerfSummary] = useState<any>({});

  useEffect(() => {
    if (user) {
      fetchStats();
      fetchRecentCooperations();
      fetchNotifications();
      fetchPerfSummary();
    }
  }, [user]);

  const fetchStats = async () => {
    try {
      const data = await cooperationApi.getStats({ userId: user?.id, role: user?.role });
      setStats(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchRecentCooperations = async () => {
    try {
      const params: any = { pageSize: 5, page: 1 };
      if (user?.role === 'business') {
        params.businessUserId = user.id;
      }
      if (user?.role === 'supervisor') {
        params.supervisorUserId = user.id;
      }
      const res = await cooperationApi.getCooperations(params);
      setRecentCooperations(res.list);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await notificationApi.getNotifications({
        userId: user!.id,
        pageSize: 5,
        page: 1,
      });
      setNotifications(res.list);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchPerfSummary = async () => {
    try {
      const data = await performanceApi.getSummary({});
      setPerfSummary(data);
    } catch (e) {
      console.error(e);
    }
  };

  const statusMap: Record<string, { text: string; color: string }> = {
    draft: { text: '草稿', color: 'default' },
    pending_approval: { text: '待审批', color: 'warning' },
    approved: { text: '已通过', color: 'success' },
    rejected: { text: '已拒绝', color: 'error' },
    in_progress: { text: '进行中', color: 'processing' },
    content_submitted: { text: '内容待验收', color: 'warning' },
    content_approved: { text: '内容已验收', color: 'success' },
    settling: { text: '结算中', color: 'processing' },
    completed: { text: '已完成', color: 'success' },
    cancelled: { text: '已取消', color: 'default' },
  };

  const statCards = [
    { title: '合作总数', value: stats?.totalCooperations || 0, icon: <FileTextOutlined style={{ color: '#1890ff', fontSize: 24 }} />, color: '#1890ff' },
    { title: '待审批', value: stats?.pendingApproval || 0, icon: <ClockCircleOutlined style={{ color: '#faad14', fontSize: 24 }} />, color: '#faad14' },
    { title: '进行中', value: stats?.inProgress || 0, icon: <TrophyOutlined style={{ color: '#52c41a', fontSize: 24 }} />, color: '#52c41a' },
    { title: '已完成', value: stats?.completed || 0, icon: <CheckCircleOutlined style={{ color: '#722ed1', fontSize: 24 }} />, color: '#722ed1' },
  ];

  const perfCards = [
    { title: '总预约', value: perfSummary?.totalAppointments || 0, icon: '📅' },
    { title: '总到院', value: perfSummary?.totalVisits || 0, icon: '🏥' },
    { title: '总成交', value: perfSummary?.totalTransactions || 0, icon: '💰' },
    { title: '成交金额', value: `¥${(perfSummary?.totalTransactionAmount || 0).toLocaleString()}`, icon: '💵' },
  ];

  const notificationTypeIcon: Record<string, string> = {
    cooperation_submitted: '📝',
    cooperation_approved: '✅',
    cooperation_rejected: '❌',
    content_submitted: '🎬',
    content_approved: '👍',
    content_rejected: '👎',
    budget_warning: '⚠️',
    commission_warning: '💰',
    commission_paid: '💳',
    daily_performance: '📊',
    approval_pending: '⏳',
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={4} style={{ margin: 0 }}>
          工作台
          <Text type="secondary" style={{ marginLeft: 12, fontSize: 14, fontWeight: 'normal' }}>
            {dayjs().format('YYYY年MM月DD日 dddd')}
          </Text>
        </Title>
      </div>

      <Row gutter={[16, 16]} className="mb-24">
        {statCards.map((stat, index) => (
          <Col span={6} key={index}>
            <Card bordered={false} className="stat-card">
              <div className="flex justify-between items-center">
                <div>
                  <div className="stat-card-title">{stat.title}</div>
                  <div className="stat-card-value" style={{ color: stat.color }}>{stat.value}</div>
                </div>
                <div style={{ fontSize: 32 }}>{stat.icon}</div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} className="mb-24">
        <Col span={16}>
          <Card 
            title="业绩概览" 
            bordered={false}
            extra={<Button type="link" onClick={() => navigate('/performance')}>查看更多 <ArrowRightOutlined /></Button>}
          >
            <Row gutter={[16, 16]}>
              {perfCards.map((perf, index) => (
                <Col span={6} key={index}>
                  <div style={{ textAlign: 'center', padding: '16px 0' }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>{perf.icon}</div>
                    <div style={{ fontSize: 24, fontWeight: 600, color: '#333' }}>{perf.value}</div>
                    <div style={{ color: '#999', fontSize: 13, marginTop: 4 }}>{perf.title}</div>
                  </div>
                </Col>
              ))}
            </Row>
          </Card>
        </Col>

        <Col span={8}>
          <Card 
            title="快捷操作" 
            bordered={false}
          >
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              {user?.role === 'business' && (
                <Button 
                  type="primary" 
                  size="large" 
                  block 
                  icon={<FileTextOutlined />}
                  onClick={() => navigate('/cooperations/create')}
                >
                  新建合作申请
                </Button>
              )}
              <Button 
                size="large" 
                block 
                icon={<TeamOutlined />}
                onClick={() => navigate('/influencers')}
              >
                达人库
              </Button>
              <Button 
                size="large" 
                block 
                icon={<DollarOutlined />}
                onClick={() => navigate('/commissions')}
              >
                佣金结算
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col span={14}>
          <Card 
            title="最近合作" 
            bordered={false}
            extra={<Button type="link" onClick={() => navigate('/cooperations')}>查看全部 <ArrowRightOutlined /></Button>}
          >
            <List
              dataSource={recentCooperations}
              renderItem={(item) => (
                <List.Item
                  actions={[
                    <Button type="link" size="small" onClick={() => navigate(`/cooperations/${item.id}`)}>
                      详情
                    </Button>
                  ]}
                >
                  <List.Item.Meta
                    title={
                      <Space>
                        <span>{item.influencerNickname}</span>
                        <Tag color="blue">{item.platform}</Tag>
                        <Tag color={statusMap[item.status].color}>
                          {statusMap[item.status].text}
                        </Tag>
                      </Space>
                    }
                    description={
                      <Space size={16}>
                        <Text type="secondary">项目：{item.mainProject}</Text>
                        <Text type="secondary">门店：{item.expectedStore}</Text>
                        <Text type="secondary">报价：¥{item.quote.toLocaleString()}</Text>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col span={10}>
          <Card 
            title={
              <Space>
                <BellOutlined style={{ color: '#1890ff' }} />
                消息通知
              </Space>
            }
            bordered={false}
            extra={<Button type="link" onClick={() => navigate('/notifications')}>全部消息</Button>}
          >
            <List
              dataSource={notifications}
              renderItem={(item) => (
                <List.Item 
                  style={{ 
                    padding: '8px 0', 
                    borderBottom: '1px solid #f0f0f0',
                    cursor: 'pointer',
                    opacity: item.isRead ? 0.6 : 1,
                  }}
                  onClick={() => {
                    if (item.relatedId && item.relatedType === 'cooperation') {
                      navigate(`/cooperations/${item.relatedId}`);
                    } else if (item.relatedId && item.relatedType === 'commission') {
                      navigate(`/commissions`);
                    }
                  }}
                >
                  <List.Item.Meta
                    avatar={
                      <div style={{ fontSize: 24 }}>
                        {notificationTypeIcon[item.type] || '📩'}
                      </div>
                    }
                    title={
                      <Space size={8}>
                        {!item.isRead && <div style={{ width: 8, height: 8, background: '#ff4d4f', borderRadius: '50%' }} />}
                        <span style={{ fontWeight: item.isRead ? 'normal' : 500 }}>{item.title}</span>
                      </Space>
                    }
                    description={
                      <div>
                        <div style={{ fontSize: 13, color: '#666' }}>{item.content}</div>
                        <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
                          {dayjs(item.createdAt).fromNow()}
                        </div>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;
