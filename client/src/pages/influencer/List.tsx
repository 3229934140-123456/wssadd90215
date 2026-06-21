import React, { useEffect, useState } from 'react';
import { 
  Card, Table, Button, Space, Tag, Input, Select, Typography, 
  Avatar, Rate, Modal, Form, message, Row, Col
} from 'antd';
import { 
  SearchOutlined, PlusOutlined, EyeOutlined, StarOutlined,
  TeamOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { influencerApi } from '../../api/influencer';
import { commonApi } from '../../api/common';
import type { Influencer } from '../../types';

const { Title } = Typography;
const { Option } = Select;

const InfluencerListPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState<Influencer[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [level, setLevel] = useState<string>('');
  const [platform, setPlatform] = useState<string>('');
  const [keyword, setKeyword] = useState('');
  const [platforms, setPlatforms] = useState<any[]>([]);
  const [levels, setLevels] = useState<any[]>([]);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [createForm] = Form.useForm();

  useEffect(() => {
    fetchList();
    fetchOptions();
  }, [page, pageSize, level, platform, keyword]);

  const fetchList = async () => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (level) params.level = level;
      if (platform) params.platform = platform;
      if (keyword) params.keyword = keyword;
      
      const res = await influencerApi.getInfluencers(params);
      setList(res.list);
      setTotal(res.total);
    } catch (e) {
      message.error('加载列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchOptions = async () => {
    try {
      const [p, l] = await Promise.all([
        commonApi.getPlatforms(),
        commonApi.getLevels(),
      ]);
      setPlatforms(p);
      setLevels(l);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreate = async () => {
    try {
      const values = await createForm.validateFields();
      await influencerApi.createInfluencer(values);
      message.success('创建成功');
      setCreateModalVisible(false);
      createForm.resetFields();
      fetchList();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('创建失败');
    }
  };

  const levelMap: Record<string, { color: string; label: string }> = {
    S: { color: '#f5222d', label: 'S级 - 头部' },
    A: { color: '#fa8c16', label: 'A级 - 腰部' },
    B: { color: '#1890ff', label: 'B级 - 初级' },
    C: { color: '#52c41a', label: 'C级 - 素人' },
  };

  const columns = [
    {
      title: '达人信息',
      dataIndex: 'nickname',
      key: 'nickname',
      render: (text: string, record: Influencer) => (
        <Space>
          <Avatar size={40} style={{ backgroundColor: levelMap[record.level]?.color }}>
            {text.charAt(0)}
          </Avatar>
          <Space direction="vertical" size={2}>
            <span style={{ fontWeight: 500 }}>{text}</span>
            <Space size={8}>
              <Tag color={levelMap[record.level]?.color} style={{ margin: 0 }}>
                {record.level}级
              </Tag>
              <span style={{ color: '#999', fontSize: 12 }}>{record.platform}</span>
            </Space>
          </Space>
        </Space>
      ),
    },
    {
      title: '粉丝数',
      dataIndex: 'followers',
      key: 'followers',
      render: (value: number) => {
        if (value >= 10000) {
          return `${(value / 10000).toFixed(1)}万`;
        }
        return value.toLocaleString();
      },
      width: 100,
    },
    {
      title: '历史合作',
      dataIndex: 'totalCooperations',
      key: 'totalCooperations',
      width: 100,
      render: (value: number) => `${value}次`,
    },
    {
      title: '平均评分',
      dataIndex: 'avgScore',
      key: 'avgScore',
      width: 140,
      render: (value: number) => (
        <Space>
          <Rate disabled value={value} count={5} style={{ fontSize: 14 }} />
          <span style={{ color: '#fa8c16', fontWeight: 500 }}>{value.toFixed(1)}</span>
        </Space>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: Influencer) => (
        <Space size="small">
          <Button 
            type="link" 
            size="small" 
            icon={<EyeOutlined />}
            onClick={() => navigate(`/influencers/${record.id}`)}
          >
            详情
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header flex justify-between items-center">
        <Title level={4} style={{ margin: 0 }}>达人管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalVisible(true)}>
          新增达人
        </Button>
      </div>

      <Card bordered={false} className="mb-16">
        <Space size={16} wrap>
          <Input
            placeholder="搜索达人昵称/微信"
            prefix={<SearchOutlined />}
            style={{ width: 240 }}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            allowClear
          />
          <Select
            placeholder="达人等级"
            style={{ width: 130 }}
            value={level || undefined}
            onChange={(v) => setLevel(v)}
            allowClear
          >
            {levels.map(item => (
              <Option key={item.value} value={item.value}>{item.label}</Option>
            ))}
          </Select>
          <Select
            placeholder="平台"
            style={{ width: 130 }}
            value={platform || undefined}
            onChange={(v) => setPlatform(v)}
            allowClear
          >
            {platforms.map(item => (
              <Option key={item.value} value={item.value}>{item.label}</Option>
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
            showTotal: (total) => `共 ${total} 位达人`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
        />
      </Card>

      <Modal
        title="新增达人"
        open={createModalVisible}
        onOk={handleCreate}
        onCancel={() => setCreateModalVisible(false)}
        okText="创建"
        cancelText="取消"
        width={500}
      >
        <Form form={createForm} layout="vertical">
          <Form.Item
            label="达人昵称"
            name="nickname"
            rules={[{ required: true, message: '请输入达人昵称' }]}
          >
            <Input placeholder="请输入达人昵称" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="平台"
                name="platform"
                rules={[{ required: true, message: '请选择平台' }]}
              >
                <Select placeholder="请选择平台">
                  {platforms.map(item => (
                    <Option key={item.value} value={item.value}>{item.label}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="等级"
                name="level"
                rules={[{ required: true, message: '请选择等级' }]}
              >
                <Select placeholder="请选择等级">
                  {levels.map(item => (
                    <Option key={item.value} value={item.value}>{item.label}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            label="粉丝数"
            name="followers"
          >
            <Input type="number" placeholder="请输入粉丝数" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="联系电话" name="phone">
                <Input placeholder="请输入联系电话" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="微信号" name="wechat">
                <Input placeholder="请输入微信号" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};

export default InfluencerListPage;
