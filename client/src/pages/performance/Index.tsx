import React, { useEffect, useState } from 'react';
import { 
  Card, Row, Col, Table, Button, Space, Tag, Input, Select, 
  Typography, DatePicker, Modal, Form, message, Statistic, Tooltip
} from 'antd';
import { 
  SearchOutlined, EditOutlined, CalendarOutlined,
  TeamOutlined, ShoppingOutlined, DollarOutlined, ReloadOutlined, InfoCircleOutlined
} from '@ant-design/icons';
import { useUserStore } from '../../store/userStore';
import { performanceApi } from '../../api/performance';
import { cooperationApi } from '../../api/cooperation';
import dayjs from 'dayjs';
import type { PerformanceDaily, TransactionOrder, Cooperation } from '../../types';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

const PerformancePage: React.FC = () => {
  const { user } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [dailyList, setDailyList] = useState<PerformanceDaily[]>([]);
  const [orders, setOrders] = useState<TransactionOrder[]>([]);
  const [ordersTotal, setOrdersTotal] = useState(0);
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersPageSize, setOrdersPageSize] = useState(10);
  const [cooperationId, setCooperationId] = useState<string>('');
  const [cooperations, setCooperations] = useState<Cooperation[]>([]);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [summary, setSummary] = useState<any>({});
  const [attributeModalVisible, setAttributeModalVisible] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<TransactionOrder | null>(null);
  const [attributeForm] = Form.useForm();
  const [orderStatus, setOrderStatus] = useState<string>('');

  useEffect(() => {
    fetchCooperations();
    fetchDaily();
    fetchSummary();
    fetchOrders();
  }, [cooperationId, startDate, endDate, ordersPage, ordersPageSize, orderStatus, user]);

  const fetchCooperations = async () => {
    try {
      const params: any = { pageSize: 100 };
      if (user?.role === 'business') params.businessUserId = user.id;
      const res = await cooperationApi.getCooperations(params);
      setCooperations(res.list);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDaily = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (cooperationId) params.cooperationId = cooperationId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const data = await performanceApi.getDaily(params);
      setDailyList(data);
    } catch (e) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const params: any = {};
      if (cooperationId) params.cooperationId = cooperationId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const data = await performanceApi.getSummary(params);
      setSummary(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchOrders = async () => {
    try {
      const params: any = { page: ordersPage, pageSize: ordersPageSize };
      if (cooperationId) params.cooperationId = cooperationId;
      if (orderStatus) params.status = orderStatus;
      const res = await performanceApi.getOrders(params);
      setOrders(res.list);
      setOrdersTotal(res.total);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAttribute = (record: TransactionOrder) => {
    setCurrentOrder(record);
    attributeForm.setFieldsValue({
      evidence: record.attributionEvidence || '',
      cooperationId: record.cooperationId || '',
    });
    setAttributeModalVisible(true);
  };

  const handleSubmitAttribute = async () => {
    try {
      const values = await attributeForm.validateFields();
      await performanceApi.attributeOrder(currentOrder!.id, {
        evidence: values.evidence,
        attributedBy: user!.id,
        cooperationId: values.cooperationId,
      });
      message.success('归因成功');
      setAttributeModalVisible(false);
      fetchOrders();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('操作失败');
    }
  };

  const handleGenerateDailyDiff = async () => {
    try {
      const res = await performanceApi.generateDailyDiff();
      message.success(`已生成 ${res.sentCount} 条业绩变化提醒`);
    } catch (e) {
      message.error('生成失败');
    }
  };

  const dailyColumns = [
    { 
      title: '日期', 
      dataIndex: 'date', 
      key: 'date', 
      width: 120,
      fixed: 'left' as const,
    },
    { 
      title: '预约', 
      dataIndex: 'appointments', 
      key: 'appointments', 
      width: 80,
      render: (v: number) => <span style={{ color: '#1890ff', fontWeight: 500 }}>{v}</span>,
    },
    { 
      title: '到院', 
      dataIndex: 'visits', 
      key: 'visits', 
      width: 80,
      render: (v: number) => <span style={{ color: '#52c41a', fontWeight: 500 }}>{v}</span>,
    },
    { 
      title: '成交', 
      dataIndex: 'transactions', 
      key: 'transactions', 
      width: 80,
      render: (v: number) => <span style={{ color: '#fa8c16', fontWeight: 500 }}>{v}</span>,
    },
    { 
      title: '成交金额', 
      dataIndex: 'transactionAmount', 
      key: 'transactionAmount',
      render: (v: number) => <span style={{ color: '#722ed1', fontWeight: 500 }}>¥{v.toLocaleString()}</span>,
    },
    { 
      title: '退款', 
      dataIndex: 'refunds', 
      key: 'refunds', 
      width: 80,
      render: (v: number) => <span style={{ color: v > 0 ? '#ff4d4f' : '#999' }}>{v}</span>,
    },
    { 
      title: '退款金额', 
      dataIndex: 'refundAmount', 
      key: 'refundAmount',
      render: (v: number) => v > 0 ? <span style={{ color: '#ff4d4f' }}>¥{v.toLocaleString()}</span> : '-',
    },
  ];

  const orderColumns = [
    { title: '订单号', dataIndex: 'orderNo', key: 'orderNo' },
    { title: '客户姓名', dataIndex: 'customerName', key: 'customerName' },
    { title: '项目名称', dataIndex: 'projectName', key: 'projectName' },
    { 
      title: '金额', 
      dataIndex: 'amount', 
      key: 'amount',
      render: (v: number) => `¥${v.toLocaleString()}`,
    },
    { title: '门店', dataIndex: 'storeName', key: 'storeName' },
    { 
      title: '状态', 
      dataIndex: 'status', 
      key: 'status',
      render: (v: string) => {
        const map: Record<string, { text: string; color: string }> = {
          pending: { text: '待付款', color: 'default' },
          paid: { text: '已付款', color: 'processing' },
          completed: { text: '已完成', color: 'success' },
          refunded: { text: '已退款', color: 'error' },
        };
        return <Tag color={map[v]?.color}>{map[v]?.text}</Tag>;
      },
    },
    { 
      title: '归因状态', 
      dataIndex: 'attributionEvidence', 
      key: 'attribution',
      render: (v: string) => v ? (
        <Tag color="green">已归因</Tag>
      ) : (
        <Tag color="default">未归因</Tag>
      ),
    },
    { 
      title: '操作', 
      key: 'action',
      width: 120,
      render: (_: any, record: TransactionOrder) => (
        <Button 
          type="link" 
          size="small" 
          icon={<EditOutlined />}
          onClick={() => handleAttribute(record)}
        >
          {record.attributionEvidence ? '编辑归因' : '补充归因'}
        </Button>
      ),
    },
  ];

  const statCards = [
    { 
      title: '总预约', 
      value: summary?.totalAppointments || 0, 
      icon: <CalendarOutlined style={{ color: '#1890ff', fontSize: 20 }} />,
      color: '#1890ff',
    },
    { 
      title: '总到院', 
      value: summary?.totalVisits || 0, 
      icon: <TeamOutlined style={{ color: '#52c41a', fontSize: 20 }} />,
      color: '#52c41a',
    },
    { 
      title: '总成交', 
      value: summary?.totalTransactions || 0, 
      icon: <ShoppingOutlined style={{ color: '#fa8c16', fontSize: 20 }} />,
      color: '#fa8c16',
    },
    { 
      title: '成交金额', 
      value: `¥${(summary?.totalTransactionAmount || 0).toLocaleString()}`, 
      icon: <DollarOutlined style={{ color: '#722ed1', fontSize: 20 }} />,
      color: '#722ed1',
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header flex justify-between items-center">
        <Title level={4} style={{ margin: 0 }}>业绩追踪</Title>
        <Space>
          <Button type="primary" onClick={handleGenerateDailyDiff}>
            生成今日变化提醒
          </Button>
          <Tooltip title="按合作对比前一天，给商务和主管发送变化消息，可在消息中心点击跳回对应合作">
            <InfoCircleOutlined style={{ color: '#999', cursor: 'help' }} />
          </Tooltip>
          <Button icon={<ReloadOutlined />} onClick={fetchDaily}>
            刷新数据
          </Button>
        </Space>
      </div>

      <Card bordered={false} className="mb-16">
        <Space size={16} wrap>
          <Select
            placeholder="选择合作达人"
            style={{ width: 220 }}
            value={cooperationId || undefined}
            onChange={(v) => setCooperationId(v)}
            allowClear
            showSearch
            optionFilterProp="children"
          >
            {cooperations.map(item => (
              <Option key={item.id} value={item.id}>
                {item.influencerNickname} - {item.mainProject}
              </Option>
            ))}
          </Select>
          <RangePicker 
            onChange={(dates) => {
              if (dates && dates[0] && dates[1]) {
                setStartDate(dates[0].format('YYYY-MM-DD'));
                setEndDate(dates[1].format('YYYY-MM-DD'));
              } else {
                setStartDate('');
                setEndDate('');
              }
            }}
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={fetchDaily}>
            查询
          </Button>
        </Space>
      </Card>

      <Row gutter={[16, 16]} className="mb-16">
        {statCards.map((stat, index) => (
          <Col span={6} key={index}>
            <Card bordered={false} className="stat-card">
              <div className="flex justify-between items-center">
                <div>
                  <div className="stat-card-title">{stat.title}</div>
                  <div className="stat-card-value" style={{ color: stat.color, fontSize: 24 }}>
                    {stat.value}
                  </div>
                </div>
                <div>{stat.icon}</div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Card 
        bordered={false} 
        title="每日业绩数据"
        className="mb-16"
      >
        <Table
          rowKey="id"
          loading={loading}
          columns={dailyColumns}
          dataSource={dailyList}
          pagination={false}
          scroll={{ x: 600 }}
          size="small"
        />
      </Card>

      <Card 
        bordered={false} 
        title="成交订单"
        extra={
          <Select
            placeholder="订单状态"
            style={{ width: 120 }}
            value={orderStatus || undefined}
            onChange={(v) => setOrderStatus(v)}
            allowClear
            size="small"
          >
            <Option value="pending">待付款</Option>
            <Option value="paid">已付款</Option>
            <Option value="completed">已完成</Option>
            <Option value="refunded">已退款</Option>
          </Select>
        }
      >
        <Table
          rowKey="id"
          columns={orderColumns}
          dataSource={orders}
          pagination={{
            current: ordersPage,
            pageSize: ordersPageSize,
            total: ordersTotal,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (p, ps) => {
              setOrdersPage(p);
              setOrdersPageSize(ps);
            },
          }}
          size="small"
        />
      </Card>

      <Modal
        title="补充归因证据"
        open={attributeModalVisible}
        onOk={handleSubmitAttribute}
        onCancel={() => setAttributeModalVisible(false)}
        okText="保存"
        cancelText="取消"
        width={500}
      >
        <Form form={attributeForm} layout="vertical">
          <Form.Item label="关联合作" name="cooperationId">
            <Select placeholder="选择关联的合作">
              {cooperations.map(item => (
                <Option key={item.id} value={item.id}>
                  {item.influencerNickname} - {item.mainProject}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            label="归因证据"
            name="evidence"
            rules={[{ required: true, message: '请输入归因证据' }]}
          >
            <Input.TextArea 
              rows={4} 
              placeholder="请输入归因证据，如客户提及来源、聊天记录截图描述等"
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default PerformancePage;
