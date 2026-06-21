import React, { useEffect, useState } from 'react';
import { 
  Card, List, Button, Space, Tag, Typography, 
  Input, Select, Empty, Badge, message, Divider,
  Row, Col
} from 'antd';
import { 
  BellOutlined, CheckOutlined, ReadOutlined,
  FileTextOutlined, DollarOutlined, WarningOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useUserStore } from '../../store/userStore';
import { notificationApi } from '../../api/notification';
import dayjs from 'dayjs';
import type { Notification, NotificationType } from '../../types';

const { Title, Text } = Typography;
const { Option } = Select;

const NotificationPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState<Notification[]>([]);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [type, setType] = useState<string>('');
  const [isRead, setIsRead] = useState<string>('');

  useEffect(() => {
    if (user) {
      fetchList();
    }
  }, [page, pageSize, type, isRead, user]);

  const fetchList = async () => {
    setLoading(true);
    try {
      const params: any = { 
        userId: user!.id,
        page, 
        pageSize,
      };
      if (type) params.type = type;
      if (isRead !== '') params.isRead = isRead === 'true';
      
      const res = await notificationApi.getNotifications(params);
      setList(res.list);
      setTotal(res.total);
      setUnreadCount(res.unreadCount);
    } catch (e) {
      message.error('加载消息失败');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationApi.markAsRead(id);
      fetchList();
    } catch (e) {
      message.error('操作失败');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead(user!.id);
      message.success('已全部标记为已读');
      fetchList();
    } catch (e) {
      message.error('操作失败');
    }
  };

  const handleItemClick = (item: Notification) => {
    if (!item.isRead) {
      handleMarkAsRead(item.id);
    }
    
    if (item.relatedId && item.relatedType === 'cooperation') {
      navigate(`/cooperations/${item.relatedId}`);
    } else if (item.relatedId && item.relatedType === 'commission') {
      navigate(`/commissions/${item.relatedId}`);
    } else if (item.relatedId && item.relatedType === 'content') {
      navigate(`/contents/${item.relatedId}`);
    }
  };

  const typeIconMap: Record<NotificationType, string> = {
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

  const typeColorMap: Record<NotificationType, string> = {
    cooperation_submitted: 'blue',
    cooperation_approved: 'green',
    cooperation_rejected: 'red',
    content_submitted: 'purple',
    content_approved: 'green',
    content_rejected: 'red',
    budget_warning: 'orange',
    commission_warning: 'orange',
    commission_paid: 'green',
    daily_performance: 'blue',
    approval_pending: 'gold',
  };

  const typeNameMap: Record<NotificationType, string> = {
    cooperation_submitted: '合作申请',
    cooperation_approved: '合作通过',
    cooperation_rejected: '合作拒绝',
    content_submitted: '内容提交',
    content_approved: '内容通过',
    content_rejected: '内容拒绝',
    budget_warning: '预算提醒',
    commission_warning: '佣金提醒',
    commission_paid: '佣金支付',
    daily_performance: '业绩推送',
    approval_pending: '待审批',
  };

  const typeOptions = [
    { value: 'cooperation_submitted', label: '合作申请' },
    { value: 'cooperation_approved', label: '合作通过' },
    { value: 'cooperation_rejected', label: '合作拒绝' },
    { value: 'content_submitted', label: '内容提交' },
    { value: 'content_approved', label: '内容通过' },
    { value: 'content_rejected', label: '内容拒绝' },
    { value: 'budget_warning', label: '预算提醒' },
    { value: 'commission_warning', label: '佣金提醒' },
    { value: 'commission_paid', label: '佣金支付' },
    { value: 'daily_performance', label: '业绩推送' },
    { value: 'approval_pending', label: '待审批' },
  ];

  return (
    <div className="page-container">
      <div className="page-header flex justify-between items-center">
        <Space>
          <Title level={4} style={{ margin: 0 }}>
            <BellOutlined style={{ marginRight: 8 }} />
            消息中心
          </Title>
          <Badge count={unreadCount} offset={[4, 2]}>
            <Tag color="blue">
              未读 {unreadCount} 条
            </Tag>
          </Badge>
        </Space>
        <Space>
          <Button 
            icon={<ReadOutlined />} 
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0}
          >
            全部已读
          </Button>
        </Space>
      </div>

      <Row gutter={[16, 16]}>
        <Col span={18}>
          <Card 
            bordered={false}
            title="消息列表"
            extra={
              <Space size={12}>
                <Select
                  placeholder="消息类型"
                  style={{ width: 140 }}
                  value={type || undefined}
                  onChange={(v) => setType(v)}
                  allowClear
                  size="small"
                >
                  {typeOptions.map(item => (
                    <Option key={item.value} value={item.value}>{item.label}</Option>
                  ))}
                </Select>
                <Select
                  placeholder="读取状态"
                  style={{ width: 120 }}
                  value={isRead || undefined}
                  onChange={(v) => setIsRead(v)}
                  allowClear
                  size="small"
                >
                  <Option value="false">未读</Option>
                  <Option value="true">已读</Option>
                </Select>
              </Space>
            }
          >
            {list.length > 0 ? (
              <List
                dataSource={list}
                loading={loading}
                pagination={{
                  current: page,
                  pageSize,
                  total,
                  showSizeChanger: true,
                  showQuickJumper: true,
                  showTotal: (total) => `共 ${total} 条消息`,
                  onChange: (p, ps) => {
                    setPage(p);
                    setPageSize(ps);
                  },
                }}
                renderItem={(item) => (
                  <List.Item
                    style={{
                      cursor: 'pointer',
                      padding: '16px 12px',
                      background: item.isRead ? 'transparent' : '#f0f7ff',
                      borderBottom: '1px solid #f0f0f0',
                      borderRadius: 4,
                      marginBottom: 4,
                    }}
                    onClick={() => handleItemClick(item)}
                    className="notification-item"
                  >
                    <List.Item.Meta
                      avatar={
                        <div style={{ fontSize: 28 }}>
                          {typeIconMap[item.type] || '📩'}
                        </div>
                      }
                      title={
                        <Space size={8} style={{ width: '100%', justifyContent: 'space-between' }}>
                          <Space>
                            {!item.isRead && (
                              <div style={{ 
                                width: 8, 
                                height: 8, 
                                background: '#ff4d4f', 
                                borderRadius: '50%',
                                flexShrink: 0,
                              }} />
                            )}
                            <span style={{ fontWeight: item.isRead ? 'normal' : 500, fontSize: 15 }}>
                              {item.title}
                            </span>
                            <Tag color={typeColorMap[item.type]} style={{ marginLeft: 8 }}>
                              {typeNameMap[item.type]}
                            </Tag>
                          </Space>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {dayjs(item.createdAt).fromNow()}
                          </Text>
                        </Space>
                      }
                      description={
                        <div style={{ fontSize: 14, color: '#666', marginTop: 4 }}>
                          {item.content}
                        </div>
                      }
                    />
                    {!item.isRead && (
                      <Button 
                        type="text" 
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkAsRead(item.id);
                        }}
                      >
                        标记已读
                      </Button>
                    )}
                  </List.Item>
                )}
              />
            ) : (
              <Empty description="暂无消息" />
            )}
          </Card>
        </Col>

        <Col span={6}>
          <Card bordered={false} title="消息统计">
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <div style={{ fontSize: 36, fontWeight: 600, color: '#1890ff' }}>
                {unreadCount}
              </div>
              <div style={{ fontSize: 13, color: '#999', marginTop: 4 }}>
                未读消息
              </div>
            </div>
            <Divider />
            <div>
              <p style={{ marginBottom: 8 }}><Text type="secondary">消息总数：</Text>{total}</p>
              <p style={{ marginBottom: 8 }}><Text type="secondary">已读消息：</Text>{total - unreadCount}</p>
            </div>
          </Card>

          <Card 
            bordered={false} 
            title="快捷操作"
            style={{ marginTop: 16 }}
          >
            <Space direction="vertical" style={{ width: '100%' }} size="small">
              <Button 
                block 
                icon={<FileTextOutlined />}
                onClick={() => navigate('/cooperations')}
              >
                合作申请
              </Button>
              <Button 
                block 
                icon={<DollarOutlined />}
                onClick={() => navigate('/commissions')}
              >
                佣金审批
              </Button>
              <Button 
                block 
                icon={<WarningOutlined />}
                onClick={() => {
                  setType('budget_warning');
                  setPage(1);
                }}
              >
                异常提醒
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default NotificationPage;
