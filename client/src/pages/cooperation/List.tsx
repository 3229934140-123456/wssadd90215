import React, { useEffect, useState } from 'react';
import { 
  Card, Table, Button, Space, Tag, Input, Select, DatePicker, 
  Modal, Form, message, Popconfirm, Typography
} from 'antd';
import { 
  PlusOutlined, SearchOutlined, EyeOutlined, EditOutlined, 
  DeleteOutlined, CheckOutlined, CloseOutlined 
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useUserStore } from '../../store/userStore';
import { cooperationApi } from '../../api/cooperation';
import { influencerApi } from '../../api/influencer';
import { commonApi } from '../../api/common';
import dayjs from 'dayjs';
import type { Cooperation, Influencer } from '../../types';

const { Title } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

const CooperationListPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState<Cooperation[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [status, setStatus] = useState<string>('');
  const [keyword, setKeyword] = useState('');
  const [approveModalVisible, setApproveModalVisible] = useState(false);
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [currentCoop, setCurrentCoop] = useState<Cooperation | null>(null);
  const [approveForm] = Form.useForm();
  const [rejectForm] = Form.useForm();
  const [influencers, setInfluencers] = useState<Influencer[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [settlementMethods] = useState([
    { value: 'base_fee', label: '基础费' },
    { value: 'commission', label: '纯佣金' },
    { value: 'base_plus_commission', label: '基础费+佣金' },
  ]);

  useEffect(() => {
    fetchList();
    fetchInfluencers();
    fetchStores();
  }, [page, pageSize, status, keyword, user]);

  const fetchList = async () => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (status) params.status = status;
      if (keyword) params.keyword = keyword;
      if (user?.role === 'business') params.businessUserId = user.id;
      if (user?.role === 'supervisor') params.supervisorUserId = user.id;
      
      const res = await cooperationApi.getCooperations(params);
      setList(res.list);
      setTotal(res.total);
    } catch (e) {
      message.error('加载列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchInfluencers = async () => {
    try {
      const res = await influencerApi.getInfluencers({ pageSize: 100 });
      setInfluencers(res.list);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStores = async () => {
    try {
      const data = await commonApi.getStores();
      setStores(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleApprove = (record: Cooperation) => {
    setCurrentCoop(record);
    approveForm.setFieldsValue({
      budget: record.quote,
      settlementMethod: 'base_plus_commission',
      remark: '',
    });
    setApproveModalVisible(true);
  };

  const handleReject = (record: Cooperation) => {
    setCurrentCoop(record);
    rejectForm.resetFields();
    setRejectModalVisible(true);
  };

  const handleSubmitApprove = async () => {
    try {
      const values = await approveForm.validateFields();
      await cooperationApi.approveCooperation(currentCoop!.id, {
        ...values,
        supervisorUserId: user?.id,
      });
      message.success('审批通过');
      setApproveModalVisible(false);
      fetchList();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('审批失败');
    }
  };

  const handleSubmitReject = async () => {
    try {
      const values = await rejectForm.validateFields();
      await cooperationApi.rejectCooperation(currentCoop!.id, {
        reason: values.reason,
        supervisorUserId: user?.id,
      });
      message.success('已拒绝');
      setRejectModalVisible(false);
      fetchList();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await cooperationApi.deleteCooperation(id);
      message.success('删除成功');
      fetchList();
    } catch (e) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async (record: Cooperation) => {
    try {
      const supervisors = await fetchSupervisors();
      if (supervisors.length > 0) {
        await cooperationApi.submitCooperation(record.id, {
          supervisorUserId: supervisors[0].id,
          supervisorUserName: supervisors[0].name,
        });
        message.success('已提交审批');
        fetchList();
      }
    } catch (e) {
      message.error('提交失败');
    }
  };

  const fetchSupervisors = async () => {
    const { userApi } = await import('../../api/user');
    const data = await userApi.getUsers({ role: 'supervisor' });
    return data;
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

  const levelMap: Record<string, string> = {
    S: '#f5222d',
    A: '#fa8c16',
    B: '#1890ff',
    C: '#52c41a',
  };

  const columns = [
    {
      title: '达人信息',
      dataIndex: 'influencerNickname',
      key: 'influencerNickname',
      render: (_: any, record: Cooperation) => (
        <Space direction="vertical" size={4}>
          <Space>
            <span style={{ fontWeight: 500 }}>{record.influencerNickname}</span>
            <Tag color={levelMap[record.influencerLevel]} style={{ margin: 0 }}>
              {record.influencerLevel}级
            </Tag>
          </Space>
          <Tag color="blue" style={{ margin: 0 }}>{record.platform}</Tag>
        </Space>
      ),
    },
    {
      title: '合作项目',
      dataIndex: 'mainProject',
      key: 'mainProject',
    },
    {
      title: '预计门店',
      dataIndex: 'expectedStore',
      key: 'expectedStore',
    },
    {
      title: '报价',
      dataIndex: 'quote',
      key: 'quote',
      render: (value: number) => `¥${value.toLocaleString()}`,
    },
    {
      title: '预算',
      dataIndex: 'budget',
      key: 'budget',
      render: (value: number) => value ? `¥${value.toLocaleString()}` : '-',
    },
    {
      title: '商务',
      dataIndex: 'businessUserName',
      key: 'businessUserName',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={statusMap[status]?.color}>
          {statusMap[status]?.text}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value: string) => dayjs(value).format('YYYY-MM-DD'),
      width: 110,
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: any, record: Cooperation) => (
        <Space size="small">
          <Button 
            type="link" 
            size="small" 
            icon={<EyeOutlined />}
            onClick={() => navigate(`/cooperations/${record.id}`)}
          >
            详情
          </Button>
          {record.status === 'draft' && user?.role === 'business' && (
            <>
              <Button 
                type="link" 
                size="small" 
                icon={<EditOutlined />}
                onClick={() => navigate(`/cooperations/create?id=${record.id}`)}
              >
                编辑
              </Button>
              <Button 
                type="link" 
                size="small"
                onClick={() => handleSubmit(record)}
              >
                提交
              </Button>
              <Popconfirm
                title="确定删除这个合作申请吗？"
                onConfirm={() => handleDelete(record.id)}
                okText="确定"
                cancelText="取消"
              >
                <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                  删除
                </Button>
              </Popconfirm>
            </>
          )}
          {record.status === 'pending_approval' && user?.role === 'supervisor' && (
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
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header flex justify-between items-center">
        <Title level={4} style={{ margin: 0 }}>合作申请</Title>
        {user?.role === 'business' && (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/cooperations/create')}>
            新建申请
          </Button>
        )}
      </div>

      <Card bordered={false} className="mb-16">
        <Space size={16} wrap>
          <Input
            placeholder="搜索达人昵称/项目"
            prefix={<SearchOutlined />}
            style={{ width: 240 }}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            allowClear
          />
          <Select
            placeholder="选择状态"
            style={{ width: 150 }}
            value={status || undefined}
            onChange={(v) => setStatus(v)}
            allowClear
          >
            {Object.entries(statusMap).map(([key, val]) => (
              <Option key={key} value={key}>{val.text}</Option>
            ))}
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
        title="审批合作申请"
        open={approveModalVisible}
        onOk={handleSubmitApprove}
        onCancel={() => setApproveModalVisible(false)}
        okText="通过"
        cancelText="取消"
        width={500}
      >
        {currentCoop && (
          <div className="mb-16">
            <p><strong>达人：</strong>{currentCoop.influencerNickname} ({currentCoop.influencerLevel}级)</p>
            <p><strong>平台：</strong>{currentCoop.platform}</p>
            <p><strong>项目：</strong>{currentCoop.mainProject}</p>
            <p><strong>报价：</strong>¥{currentCoop.quote.toLocaleString()}</p>
          </div>
        )}
        <Form form={approveForm} layout="vertical">
          <Form.Item
            label="审批预算"
            name="budget"
            rules={[{ required: true, message: '请输入预算' }]}
          >
            <Input type="number" prefix="¥" />
          </Form.Item>
          <Form.Item
            label="结算方式"
            name="settlementMethod"
            rules={[{ required: true, message: '请选择结算方式' }]}
          >
            <Select>
              {settlementMethods.map(item => (
                <Option key={item.value} value={item.value}>{item.label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="备注" name="remark">
            <Input.TextArea rows={3} placeholder="请输入备注信息" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="拒绝合作申请"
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
    </div>
  );
};

export default CooperationListPage;
