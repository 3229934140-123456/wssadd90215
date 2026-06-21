import React, { useEffect, useState } from 'react';
import { 
  Card, Table, Button, Space, Tag, Typography, 
  Modal, Form, InputNumber, Input, message, Descriptions, Divider,
  Row, Col, Alert, Select
} from 'antd';

const { Option } = Select;
import { 
  EditOutlined, SettingOutlined, PlusOutlined,
  DollarOutlined, GiftOutlined, RiseOutlined, TrophyOutlined
} from '@ant-design/icons';
import { useUserStore } from '../../store/userStore';
import { contractApi } from '../../api/contract';
import { commonApi } from '../../api/common';
import type { ContractRule, InfluencerLevel } from '../../types';

const { Title, Text } = Typography;

const ContractPage: React.FC = () => {
  const { user } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [rules, setRules] = useState<ContractRule[]>([]);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [currentRule, setCurrentRule] = useState<ContractRule | null>(null);
  const [editForm] = Form.useForm();
  const [levels, setLevels] = useState<any[]>([]);

  useEffect(() => {
    fetchRules();
    fetchLevels();
  }, []);

  const fetchRules = async () => {
    setLoading(true);
    try {
      const data = await contractApi.getRules();
      setRules(data);
    } catch (e) {
      message.error('加载规则失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchLevels = async () => {
    try {
      const data = await commonApi.getLevels();
      setLevels(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleEdit = (rule: ContractRule) => {
    setCurrentRule(rule);
    editForm.setFieldsValue({
      baseFee: rule.baseFee,
      visitReward: rule.visitReward,
      commissionRate: rule.commissionRate * 100,
      viralReward: rule.viralReward,
      viralThreshold: rule.viralThreshold,
      description: rule.description,
    });
    setEditModalVisible(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await editForm.validateFields();
      const data = {
        baseFee: values.baseFee,
        visitReward: values.visitReward,
        commissionRate: values.commissionRate / 100,
        viralReward: values.viralReward,
        viralThreshold: values.viralThreshold,
        description: values.description,
      };

      if (currentRule) {
        await contractApi.updateRule(currentRule.id, data);
      } else {
        await contractApi.createRule({
          ...data,
          level: values.level,
        });
      }

      message.success('保存成功');
      setEditModalVisible(false);
      fetchRules();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('保存失败');
    }
  };

  const levelColorMap: Record<string, string> = {
    S: '#f5222d',
    A: '#fa8c16',
    B: '#1890ff',
    C: '#52c41a',
  };

  const levelNameMap: Record<string, string> = {
    S: 'S级 - 头部达人',
    A: 'A级 - 腰部达人',
    B: 'B级 - 初级达人',
    C: 'C级 - 素人达人',
  };

  const columns = [
    {
      title: '等级',
      dataIndex: 'level',
      key: 'level',
      width: 150,
      render: (level: string) => (
        <Space>
          <Tag 
            color={levelColorMap[level]} 
            style={{ fontSize: 14, padding: '4px 12px' }}
          >
            {level}级
          </Tag>
          <Text type="secondary">{levelNameMap[level]?.split(' - ')[1]}</Text>
        </Space>
      ),
    },
    {
      title: '基础费',
      dataIndex: 'baseFee',
      key: 'baseFee',
      width: 120,
      render: (value: number) => (
        <Space>
          <DollarOutlined style={{ color: '#1890ff' }} />
          <span style={{ fontWeight: 500 }}>¥{value.toLocaleString()}</span>
        </Space>
      ),
    },
    {
      title: '到院奖励',
      dataIndex: 'visitReward',
      key: 'visitReward',
      width: 120,
      render: (value: number) => (
        <Space>
          <GiftOutlined style={{ color: '#52c41a' }} />
          <span>¥{value.toLocaleString()}/人</span>
        </Space>
      ),
    },
    {
      title: '佣金比例',
      dataIndex: 'commissionRate',
      key: 'commissionRate',
      width: 120,
      render: (value: number) => (
        <Space>
          <RiseOutlined style={{ color: '#fa8c16' }} />
          <span>{(value * 100).toFixed(0)}%</span>
        </Space>
      ),
    },
    {
      title: '爆单奖励',
      dataIndex: 'viralReward',
      key: 'viralReward',
      width: 150,
      render: (value: number, record: ContractRule) => (
        <div>
          <div>
            <TrophyOutlined style={{ color: '#722ed1', marginRight: 8 }} />
            <span style={{ fontWeight: 500 }}>¥{value.toLocaleString()}</span>
          </div>
          <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
            播放量≥{record.viralThreshold.toLocaleString()}
          </div>
        </div>
      ),
    },
    {
      title: '说明',
      dataIndex: 'description',
      key: 'description',
      render: (text: string) => text || '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right' as const,
      render: (_: any, record: ContractRule) => (
        <Button 
          type="link" 
          size="small" 
          icon={<EditOutlined />}
          onClick={() => handleEdit(record)}
        >
          编辑
        </Button>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header flex justify-between items-center">
        <Title level={4} style={{ margin: 0 }}>
          <SettingOutlined style={{ marginRight: 8 }} />
          合同规则配置
        </Title>
        {user?.role === 'supervisor' && (
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => {
              setCurrentRule(null);
              editForm.resetFields();
              setEditModalVisible(true);
            }}
          >
            新增规则
          </Button>
        )}
      </div>

      <Alert
        message="达人等级体系"
        description="根据达人的粉丝量级、历史合作效果等因素将达人分为S/A/B/C四个等级，不同等级对应不同的合作费用和奖励标准。"
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
      />

      <Card bordered={false}>
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={rules}
          pagination={false}
          scroll={{ x: 800 }}
        />
      </Card>

      <Card 
        bordered={false} 
        style={{ marginTop: 16 }}
        title="费用说明"
      >
        <Row gutter={[24, 16]}>
          <Col span={6}>
            <div style={{ padding: 16, background: '#f0f5ff', borderRadius: 8 }}>
              <div style={{ fontSize: 14, color: '#1890ff', fontWeight: 500, marginBottom: 8 }}>
                <DollarOutlined style={{ marginRight: 6 }} />基础费
              </div>
              <p style={{ fontSize: 13, color: '#666', margin: 0 }}>
                达人合作的固定费用，根据达人等级确定，确保达人的基本收益。
              </p>
            </div>
          </Col>
          <Col span={6}>
            <div style={{ padding: 16, background: '#f6ffed', borderRadius: 8 }}>
              <div style={{ fontSize: 14, color: '#52c41a', fontWeight: 500, marginBottom: 8 }}>
                <GiftOutlined style={{ marginRight: 6 }} />到院奖励
              </div>
              <p style={{ fontSize: 13, color: '#666', margin: 0 }}>
                按实际到店人数计算的奖励，激励达人带来更多到店客户。
              </p>
            </div>
          </Col>
          <Col span={6}>
            <div style={{ padding: 16, background: '#fff7e6', borderRadius: 8 }}>
              <div style={{ fontSize: 14, color: '#fa8c16', fontWeight: 500, marginBottom: 8 }}>
                <RiseOutlined style={{ marginRight: 6 }} />成交佣金
              </div>
              <p style={{ fontSize: 13, color: '#666', margin: 0 }}>
                按实际成交金额的比例计算，提升达人推广高客单价项目的动力。
              </p>
            </div>
          </Col>
          <Col span={6}>
            <div style={{ padding: 16, background: '#f9f0ff', borderRadius: 8 }}>
              <div style={{ fontSize: 14, color: '#722ed1', fontWeight: 500, marginBottom: 8 }}>
                <TrophyOutlined style={{ marginRight: 6 }} />爆单奖励
              </div>
              <p style={{ fontSize: 13, color: '#666', margin: 0 }}>
                内容播放量达到阈值后的额外奖励，鼓励达人产出优质爆款内容。
              </p>
            </div>
          </Col>
        </Row>
      </Card>

      <Modal
        title={currentRule ? '编辑合同规则' : '新增合同规则'}
        open={editModalVisible}
        onOk={handleSubmit}
        onCancel={() => setEditModalVisible(false)}
        okText="保存"
        cancelText="取消"
        width={500}
      >
        <Form form={editForm} layout="vertical">
          {!currentRule && (
            <Form.Item
              label="达人等级"
              name="level"
              rules={[{ required: true, message: '请选择达人等级' }]}
            >
              <Select placeholder="请选择达人等级">
                {levels.map(item => (
                  <Option key={item.value} value={item.value}>{item.label}</Option>
                ))}
              </Select>
            </Form.Item>
          )}
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="基础费（元）"
                name="baseFee"
                rules={[{ required: true, message: '请输入基础费' }]}
              >
                <InputNumber 
                  style={{ width: '100%' }} 
                  min={0 as number}
                  formatter={value => `¥ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={value => parseFloat(value!.replace(/\¥\s?|(,*)/g, ''))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="到院奖励（元/人）"
                name="visitReward"
                rules={[{ required: true, message: '请输入到院奖励' }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="佣金比例（%）"
                name="commissionRate"
                rules={[{ required: true, message: '请输入佣金比例' }]}
              >
                <InputNumber 
                  style={{ width: '100%' }} 
                  min={0} 
                  max={100} 
                  step={0.5}
                  suffix="%"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="爆单奖励（元）"
                name="viralReward"
                rules={[{ required: true, message: '请输入爆单奖励' }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            label="爆单阈值（播放量）"
            name="viralThreshold"
            rules={[{ required: true, message: '请输入爆单阈值' }]}
          >
            <InputNumber style={{ width: '100%' }} min={0} />
          </Form.Item>
          <Form.Item label="规则说明" name="description">
            <Input.TextArea rows={3} placeholder="请输入规则说明" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ContractPage;
