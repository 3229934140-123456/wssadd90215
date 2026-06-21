import React, { useEffect, useState } from 'react';
import { 
  Card, Table, Button, Space, Tag, Input, Select, Typography, 
  Modal, Form, message
} from 'antd';
import { 
  PlusOutlined, SearchOutlined, EyeOutlined, CheckOutlined, 
  CloseOutlined 
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useUserStore } from '../../store/userStore';
import { contentApi } from '../../api/content';
import dayjs from 'dayjs';
import type { ContentRecord } from '../../types';

const { Title } = Typography;
const { Option } = Select;

const ContentListPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState<ContentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [status, setStatus] = useState<string>('');
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    fetchList();
  }, [page, pageSize, status, keyword, user]);

  const fetchList = async () => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (status) params.status = status;
      if (keyword) params.keyword = keyword;
      if (user?.role === 'business') params.createdBy = user.id;
      
      const res = await contentApi.getContents(params);
      setList(res.list);
      setTotal(res.total);
    } catch (e) {
      message.error('加载列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (record: ContentRecord) => {
    try {
      await contentApi.approveContent(record.id, {
        reviewerUserId: user!.id,
        cooperationId: record.cooperationId,
      });
      message.success('已通过');
      fetchList();
    } catch (e) {
      message.error('操作失败');
    }
  };

  const handleReject = (record: ContentRecord) => {
    Modal.confirm({
      title: '拒绝内容',
      content: (
        <Form layout="vertical">
          <Form.Item label="拒绝原因" name="reason" rules={[{ required: true, message: '请输入拒绝原因' }]}>
            <Input.TextArea rows={3} placeholder="请输入拒绝原因" />
          </Form.Item>
        </Form>
      ),
      onOk: async () => {
        try {
          await contentApi.rejectContent(record.id, {
            reviewerUserId: user!.id,
            reviewRemark: '内容不符合要求',
            cooperationId: record.cooperationId,
          });
          message.success('已拒绝');
          fetchList();
        } catch (e) {
          message.error('操作失败');
        }
      },
    });
  };

  const statusMap: Record<string, { text: string; color: string }> = {
    pending: { text: '待验收', color: 'warning' },
    approved: { text: '已通过', color: 'success' },
    rejected: { text: '已拒绝', color: 'error' },
  };

  const columns = [
    {
      title: '内容标题',
      dataIndex: 'title',
      key: 'title',
      render: (text: string, record: ContentRecord) => (
        <a onClick={() => navigate(`/contents/${record.id}`)}>{text}</a>
      ),
    },
    {
      title: '种草项目',
      dataIndex: 'grassProject',
      key: 'grassProject',
    },
    {
      title: '发布时间',
      dataIndex: 'publishTime',
      key: 'publishTime',
      render: (value: string) => dayjs(value).format('YYYY-MM-DD HH:mm'),
      width: 160,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Tag color={statusMap[status]?.color}>
          {statusMap[status]?.text}
        </Tag>
      ),
    },
    {
      title: '提交时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value: string) => dayjs(value).format('YYYY-MM-DD'),
      width: 120,
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_: any, record: ContentRecord) => (
        <Space size="small">
          <Button 
            type="link" 
            size="small" 
            icon={<EyeOutlined />}
            onClick={() => navigate(`/contents/${record.id}`)}
          >
            详情
          </Button>
          {record.status === 'pending' && user?.role === 'marketing' && (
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
        <Title level={4} style={{ margin: 0 }}>内容验收</Title>
        {user?.role === 'business' && (
          <Button type="primary" icon={<PlusOutlined />}>
            提交内容
          </Button>
        )}
      </div>

      <Card bordered={false} className="mb-16">
        <Space size={16}>
          <Input
            placeholder="搜索内容标题"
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
    </div>
  );
};

export default ContentListPage;
