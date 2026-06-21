import React, { useEffect, useState } from 'react';
import { 
  Card, Form, Input, Select, Button, Space, message, Row, Col, 
  Steps, Typography, Divider, Alert
} from 'antd';
import { ArrowLeftOutlined, SaveOutlined, SendOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useUserStore } from '../../store/userStore';
import { cooperationApi } from '../../api/cooperation';
import { influencerApi } from '../../api/influencer';
import { commonApi } from '../../api/common';
import type { Influencer } from '../../types';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const CooperationCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('id');
  const { user } = useUserStore();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [influencers, setInfluencers] = useState<Influencer[]>([]);
  const [selectedInfluencer, setSelectedInfluencer] = useState<Influencer | null>(null);
  const [stores, setStores] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [supervisors, setSupervisors] = useState<any[]>([]);

  useEffect(() => {
    fetchInfluencers();
    fetchStores();
    fetchProjects();
    fetchSupervisors();
    
    if (editId) {
      fetchDetail();
    }
  }, [editId]);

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

  const fetchProjects = async () => {
    try {
      const data = await commonApi.getProjects();
      setProjects(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSupervisors = async () => {
    try {
      const { userApi } = await import('../../api/user');
      const data = await userApi.getUsers({ role: 'supervisor' });
      setSupervisors(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const data = await cooperationApi.getCooperation(editId!);
      form.setFieldsValue({
        influencerId: data.influencerId,
        quote: data.quote,
        expectedStore: data.expectedStore,
        mainProject: data.mainProject,
        remark: data.remark,
      });
      const influencer = influencers.find(i => i.id === data.influencerId);
      if (influencer) {
        setSelectedInfluencer(influencer);
      }
    } catch (e) {
      message.error('加载详情失败');
    } finally {
      setLoading(false);
    }
  };

  const handleInfluencerChange = (value: string) => {
    const influencer = influencers.find(i => i.id === value);
    setSelectedInfluencer(influencer || null);
    if (influencer) {
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      
      const influencer = influencers.find(i => i.id === values.influencerId);
      if (!influencer) {
        message.error('请选择达人');
        return;
      }

      const data = {
        ...values,
        influencerNickname: influencer.nickname,
        influencerLevel: influencer.level,
        platform: influencer.platform,
        businessUserId: user!.id,
        businessUserName: user!.name,
      };

      if (editId) {
        await cooperationApi.updateCooperation(editId, data);
        message.success('保存成功');
      } else {
        await cooperationApi.createCooperation(data);
        message.success('创建成功');
      }
      
      navigate('/cooperations');
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('保存失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      
      const influencer = influencers.find(i => i.id === values.influencerId);
      if (!influencer) {
        message.error('请选择达人');
        return;
      }

      let coopId = editId;
      
      if (!editId) {
        const data = {
          ...values,
          influencerNickname: influencer.nickname,
          influencerLevel: influencer.level,
          platform: influencer.platform,
          businessUserId: user!.id,
          businessUserName: user!.name,
        };
        const newCoop = await cooperationApi.createCooperation(data);
        coopId = newCoop.id;
      }

      if (supervisors.length > 0) {
        await cooperationApi.submitCooperation(coopId!, {
          supervisorUserId: supervisors[0].id,
          supervisorUserName: supervisors[0].name,
        });
        message.success('提交成功，等待主管审批');
      }
      
      navigate('/cooperations');
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const levelMap: Record<string, string> = {
    S: '#f5222d',
    A: '#fa8c16',
    B: '#1890ff',
    C: '#52c41a',
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <Button 
          type="text" 
          icon={<ArrowLeftOutlined />} 
          onClick={() => navigate(-1)}
          style={{ marginBottom: 16 }}
        >
          返回列表
        </Button>
        <Title level={4} style={{ margin: 0 }}>
          {editId ? '编辑合作申请' : '新建合作申请'}
        </Title>
      </div>

      <Card bordered={false}>
        <Steps 
          current={editId ? 1 : 0} 
          items={[
            { title: '填写信息', description: '基本合作信息' },
            { title: '主管审批', description: '预算审批' },
            { title: '合作执行', description: '内容与业绩' },
            { title: '结算完成', description: '佣金支付' },
          ]}
          style={{ marginBottom: 32 }}
        />

        {selectedInfluencer && (
          <Alert
            message={`已选择达人：${selectedInfluencer.nickname}（${selectedInfluencer.level}级 · ${selectedInfluencer.platform}）`}
            description={`粉丝数：${selectedInfluencer.followers.toLocaleString()} · 历史合作：${selectedInfluencer.totalCooperations}次 · 平均评分：${selectedInfluencer.avgScore}分`}
            type="info"
            showIcon
            style={{ marginBottom: 24 }}
          />
        )}

        <Form
          form={form}
          layout="vertical"
          initialValues={{
            quote: 0,
          }}
        >
          <Divider orientation="left">基本信息</Divider>
          
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item
                label="选择达人"
                name="influencerId"
                rules={[{ required: true, message: '请选择达人' }]}
              >
                <Select
                  placeholder="请搜索或选择达人"
                  showSearch
                  optionFilterProp="children"
                  onChange={handleInfluencerChange}
                  filterOption={(input, option) =>
                    String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {influencers.map(item => (
                    <Option key={item.id} value={item.id}>
                      <span style={{ color: levelMap[item.level] }}>[{item.level}级]</span>
                      {' '}{item.nickname}
                      <span style={{ color: '#999', marginLeft: 8 }}>{item.platform}</span>
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="达人报价（元）"
                name="quote"
                rules={[{ required: true, message: '请输入达人报价' }]}
              >
                <Input type="number" prefix="¥" placeholder="请输入达人报价" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={24}>
            <Col span={12}>
              <Form.Item
                label="主推项目"
                name="mainProject"
                rules={[{ required: true, message: '请选择主推项目' }]}
              >
                <Select placeholder="请选择主推项目">
                  {projects.map(item => (
                    <Option key={item.id} value={item.name}>
                      {item.name}
                      {item.price && <span style={{ color: '#999', marginLeft: 8 }}>¥{item.price}</span>}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="预计探店门店"
                name="expectedStore"
                rules={[{ required: true, message: '请选择预计探店门店' }]}
              >
                <Select placeholder="请选择门店">
                  {stores.map(item => (
                    <Option key={item.id} value={item.name}>{item.name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">其他信息</Divider>

          <Form.Item label="备注说明" name="remark">
            <TextArea rows={4} placeholder="请输入备注信息" maxLength={500} showCount />
          </Form.Item>

          <div style={{ textAlign: 'center', marginTop: 32, paddingTop: 24, borderTop: '1px solid #f0f0f0' }}>
            <Space size="large">
              <Button size="large" onClick={() => navigate(-1)}>
                取消
              </Button>
              <Button 
                size="large" 
                icon={<SaveOutlined />}
                onClick={handleSave}
                loading={loading}
              >
                保存草稿
              </Button>
              <Button 
                type="primary" 
                size="large"
                icon={<SendOutlined />}
                onClick={handleSubmit}
                loading={submitting}
              >
                提交审批
              </Button>
            </Space>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default CooperationCreatePage;
