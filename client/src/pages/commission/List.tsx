import React, { useEffect, useState } from 'react';
import { 
  Card, Table, Button, Space, Tag, Input, Select, Typography, 
  Modal, Form, InputNumber, message, Steps, Alert
} from 'antd';
import { 
  SearchOutlined, EyeOutlined, CheckOutlined, CloseOutlined,
  WarningOutlined, DollarOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useUserStore } from '../../store/userStore';
import { commissionApi } from '../../api/commission';
import dayjs from 'dayjs';
import type { CommissionApproval, ApprovalStep } from '../../types';

const { Title, Text } = Typography;
const { Option } = Select;

const CommissionListPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState<CommissionApproval[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [overallStatus, setOverallStatus] = useState<string>('');
  const [currentStep, setCurrentStep] = useState<string>('');
  const [isAbnormal, setIsAbnormal] = useState<string>('');
  const [keyword, setKeyword] = useState('');
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [currentApproval, setCurrentApproval] = useState<CommissionApproval | null>(null);
  const [rejectForm] = Form.useForm();
  const [payModalVisible, setPayModalVisible] = useState(false);
  const [payForm] = Form.useForm();

  useEffect(() => {
    fetchList();
  }, [page, pageSize, overallStatus, currentStep, isAbnormal, keyword, user]);

  const fetchList = async () => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (overallStatus) params.overallStatus = overallStatus;
      if (currentStep) params.currentStep = currentStep;
      if (isAbnormal !== '') params.isAbnormal = isAbnormal === 'true';
      
      const res = await commissionApi.getApprovals(params);
      setList(res.list);
      setTotal(res.total);
    } catch (e) {
      message.error('加载列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (record: CommissionApproval) => {
    try {
      if (user?.role === 'marketing' && record.currentStep === 'marketing') {
        await commissionApi.approveMarketing(record.id, { userId: user.id });
      } else if (user?.role === 'store' && record.currentStep === 'store') {
        await commissionApi.approveStore(record.id, { userId: user.id });
      } else if (user?.role === 'finance' && record.currentStep === 'finance') {
        await commissionApi.approveFinance(record.id, { userId: user.id });
      }
      message.success('审批通过');
      fetchList();
    } catch (e) {
      message.error('操作失败');
    }
  };

  const handleReject = (record: CommissionApproval) => {
    setCurrentApproval(record);
    rejectForm.resetFields();
    setRejectModalVisible(true);
  };

  const handleSubmitReject = async () => {
    try {
      const values = await rejectForm.validateFields();
      let step: ApprovalStep = 'marketing';
      if (user?.role === 'store') step = 'store';
      if (user?.role === 'finance') step = 'finance';
      
      await commissionApi.reject(currentApproval!.id, {
        userId: user!.id,
        remark: values.reason,
        step,
      });
      message.success('已拒绝');
      setRejectModalVisible(false);
      fetchList();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('操作失败');
    }
  };

  const handlePay = (record: CommissionApproval) => {
    setCurrentApproval(record);
    payForm.setFieldsValue({
      paidAmount: record.finalAmount,
      paymentVoucher: '',
      paymentRemark: '',
    });
    setPayModalVisible(true);
  };

  const handleSubmitPay = async () => {
    try {
      const values = await payForm.validateFields();
      await commissionApi.pay(currentApproval!.id, {
        paymentVoucher: values.paymentVoucher,
        paymentRemark: values.paymentRemark,
        paidAmount: values.paidAmount,
      });
      message.success('已标记为已支付');
      setPayModalVisible(false);
      fetchList();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('操作失败');
    }
  };

  const canApprove = (record: CommissionApproval) => {
    if (record.overallStatus !== 'pending') return false;
    if (user?.role === 'marketing' && record.currentStep === 'marketing') return true;
    if (user?.role === 'store' && record.currentStep === 'store') return true;
    if (user?.role === 'finance' && record.currentStep === 'finance') return true;
    return false;
  };

  const overallStatusMap: Record<string, { text: string; color: string }> = {
    pending: { text: '审批中', color: 'processing' },
    approved: { text: '已通过', color: 'success' },
    rejected: { text: '已拒绝', color: 'error' },
    paid: { text: '已支付', color: 'success' },
  };

  const stepMap: Record<string, string> = {
    marketing: '市场确认',
    store: '门店确认',
    finance: '财务确认',
  };

  const paymentStatusMap: Record<string, { text: string; color: string }> = {
    unpaid: { text: '未付款', color: 'default' },
    processing: { text: '付款中', color: 'processing' },
    paid: { text: '已付款', color: 'success' },
    failed: { text: '付款失败', color: 'error' },
  };

  const columns = [
    {
      title: '达人',
      dataIndex: 'influencerNickname',
      key: 'influencerNickname',
      render: (text: string, record: CommissionApproval) => (
        <Space direction="vertical" size={4}>
          <span style={{ fontWeight: 500 }}>{text}</span>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.mainProject}
          </Text>
        </Space>
      ),
    },
    {
      title: '预估佣金',
      dataIndex: 'finalAmount',
      key: 'finalAmount',
      render: (value: number) => (
        <span style={{ color: '#f5222d', fontWeight: 600, fontSize: 15 }}>
          ¥{value.toLocaleString()}
        </span>
      ),
    },
    {
      title: '费用明细',
      key: 'detail',
      render: (_: any, record: CommissionApproval) => (
        <div style={{ fontSize: 12, color: '#666' }}>
          <div>基础费：¥{record.baseFee.toLocaleString()}</div>
          <div>到院奖：¥{record.visitReward.toLocaleString()}</div>
          <div>佣金：¥{record.commission.toLocaleString()}</div>
          {record.viralReward > 0 && (
            <div style={{ color: '#722ed1' }}>爆单奖：¥{record.viralReward.toLocaleString()}</div>
          )}
        </div>
      ),
    },
    {
      title: '审批进度',
      dataIndex: 'currentStep',
      key: 'currentStep',
      width: 200,
      render: (_: any, record: CommissionApproval) => (
        <Steps 
          size="small" 
          current={
            record.overallStatus === 'rejected' ? -1 :
            record.overallStatus === 'approved' || record.overallStatus === 'paid' ? 3 :
            record.currentStep === 'marketing' ? 0 :
            record.currentStep === 'store' ? 1 : 2
          }
          status={record.overallStatus === 'rejected' ? 'error' : 'process'}
          items={[
            { title: '市场', status: record.marketingStatus === 'approved' ? 'finish' : record.marketingStatus === 'rejected' ? 'error' : 'wait' },
            { title: '门店', status: record.storeStatus === 'approved' ? 'finish' : record.storeStatus === 'rejected' ? 'error' : 'wait' },
            { title: '财务', status: record.financeStatus === 'approved' ? 'finish' : record.financeStatus === 'rejected' ? 'error' : 'wait' },
          ]}
          style={{ marginBottom: 0 }}
        />
      ),
    },
    {
      title: '状态',
      key: 'status',
      width: 100,
      render: (_: any, record: CommissionApproval) => (
        <Space direction="vertical" size={4}>
          <Tag color={overallStatusMap[record.overallStatus]?.color}>
            {overallStatusMap[record.overallStatus]?.text}
          </Tag>
          {record.isAbnormal && (
            <Tag color="red" icon={<WarningOutlined />}>
              异常
            </Tag>
          )}
        </Space>
      ),
    },
    {
      title: '付款状态',
      dataIndex: 'paymentStatus',
      key: 'paymentStatus',
      width: 100,
      render: (status: string) => (
        <Tag color={paymentStatusMap[status]?.color}>
          {paymentStatusMap[status]?.text}
        </Tag>
      ),
    },
    {
      title: '提交时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value: string) => dayjs(value).format('MM-DD HH:mm'),
      width: 110,
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      fixed: 'right' as const,
      render: (_: any, record: CommissionApproval) => (
        <Space size="small">
          <Button 
            type="link" 
            size="small" 
            icon={<EyeOutlined />}
            onClick={() => navigate(`/commissions/${record.id}`)}
          >
            详情
          </Button>
          {canApprove(record) && (
            <>
              <Button 
                type="link" 
                size="small" 
                icon={<CheckOutlined />}
                onClick={() => handleApprove(record)}
              >
                通过
              </Button>
              <Button 
                type="link" 
                size="small" 
                danger
                icon={<CloseOutlined />}
                onClick={() => handleReject(record)}
              >
                拒绝
              </Button>
            </>
          )}
          {user?.role === 'finance' && record.overallStatus === 'approved' && record.paymentStatus === 'processing' && (
            <Button 
              type="link" 
              size="small"
              icon={<DollarOutlined />}
              onClick={() => handlePay(record)}
            >
              标记已付
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header flex justify-between items-center">
        <Title level={4} style={{ margin: 0 }}>佣金审批</Title>
      </div>

      <Card bordered={false} className="mb-16">
        <Space size={16} wrap>
          <Input
            placeholder="搜索达人"
            prefix={<SearchOutlined />}
            style={{ width: 200 }}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            allowClear
          />
          <Select
            placeholder="审批状态"
            style={{ width: 130 }}
            value={overallStatus || undefined}
            onChange={(v) => setOverallStatus(v)}
            allowClear
          >
            {Object.entries(overallStatusMap).map(([key, val]) => (
              <Option key={key} value={key}>{val.text}</Option>
            ))}
          </Select>
          <Select
            placeholder="当前节点"
            style={{ width: 130 }}
            value={currentStep || undefined}
            onChange={(v) => setCurrentStep(v)}
            allowClear
          >
            {Object.entries(stepMap).map(([key, val]) => (
              <Option key={key} value={key}>{val}</Option>
            ))}
          </Select>
          <Select
            placeholder="是否异常"
            style={{ width: 120 }}
            value={isAbnormal || undefined}
            onChange={(v) => setIsAbnormal(v)}
            allowClear
          >
            <Option value="true">异常</Option>
            <Option value="false">正常</Option>
          </Select>
          <Button type="primary" onClick={fetchList}>
            查询
          </Button>
        </Space>
      </Card>

      <Card bordered={false}>
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={list}
          scroll={{ x: 900 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
        />
      </Card>

      <Modal
        title="拒绝佣金审批"
        open={rejectModalVisible}
        onOk={handleSubmitReject}
        onCancel={() => setRejectModalVisible(false)}
        okText="确认拒绝"
        okButtonProps={{ danger: true }}
        cancelText="取消"
        width={500}
      >
        <Form form={rejectForm} layout="vertical">
          <Form.Item
            label="拒绝原因"
            name="reason"
            rules={[{ required: true, message: '请输入拒绝原因' }]}
          >
            <Input.TextArea rows={4} placeholder="请输入拒绝原因" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="财务确认付款"
        open={payModalVisible}
        onOk={handleSubmitPay}
        onCancel={() => setPayModalVisible(false)}
        okText="确认付款"
        okButtonProps={{ type: 'primary' }}
        cancelText="取消"
        width={500}
        destroyOnClose
      >
        <Form form={payForm} layout="vertical">
          <Form.Item
            label="实付金额"
            name="paidAmount"
            rules={[{ required: true, message: '请输入实付金额' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              min={0}
              precision={2}
              step={100}
              prefix="¥"
              placeholder="请输入实付金额"
            />
          </Form.Item>
          <Form.Item
            label="付款凭证"
            name="paymentVoucher"
          >
            <Input placeholder="截图URL或流水号文本（可选）" allowClear />
          </Form.Item>
          <Form.Item
            label="付款备注"
            name="paymentRemark"
          >
            <Input.TextArea rows={3} placeholder="付款备注（可选）" allowClear />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default CommissionListPage;
