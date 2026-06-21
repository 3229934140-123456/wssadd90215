import React, { useEffect, useState } from 'react';
import { 
  Card, Descriptions, Tag, Button, Space, Typography, 
  Row, Col, Avatar, Divider, List, Rate, Modal, Form, message, Tabs, Input
} from 'antd';
import { 
  ArrowLeftOutlined, StarOutlined, EditOutlined,
  BankOutlined, UserOutlined, MessageOutlined
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { useUserStore } from '../../store/userStore';
import { influencerApi } from '../../api/influencer';
import dayjs from 'dayjs';
import type { Influencer, Cooperation, InfluencerScore } from '../../types';

const { Title, Text } = Typography;
const { TabPane } = Tabs;

const InfluencerDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<Influencer | null>(null);
  const [scoreModalVisible, setScoreModalVisible] = useState(false);
  const [scoreForm] = Form.useForm();
  const [selectedCoop, setSelectedCoop] = useState<Cooperation | null>(null);

  useEffect(() => {
    if (id) {
      fetchDetail();
    }
  }, [id]);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const data = await influencerApi.getInfluencer(id!);
      setDetail(data);
    } catch (e) {
      message.error('加载详情失败');
    } finally {
      setLoading(false);
    }
  };

  const handleScore = (coop: Cooperation) => {
    setSelectedCoop(coop);
    scoreForm.setFieldsValue({
      score: 4,
      contentQuality: 4,
      cooperationAttitude: 4,
      deliveryTimeliness: 4,
      conversionEffect: 4,
      comment: '',
    });
    setScoreModalVisible(true);
  };

  const handleSubmitScore = async () => {
    try {
      const values = await scoreForm.validateFields();
      await influencerApi.addScore(id!, {
        cooperationId: selectedCoop!.id,
        businessUserId: user!.id,
        score: values.score,
        comment: values.comment,
        dimensions: {
          contentQuality: values.contentQuality,
          cooperationAttitude: values.cooperationAttitude,
          deliveryTimeliness: values.deliveryTimeliness,
          conversionEffect: values.conversionEffect,
        },
      });
      message.success('评分成功');
      setScoreModalVisible(false);
      fetchDetail();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('评分失败');
    }
  };

  const levelMap: Record<string, { color: string; label: string }> = {
    S: { color: '#f5222d', label: 'S级 - 头部达人' },
    A: { color: '#fa8c16', label: 'A级 - 腰部达人' },
    B: { color: '#1890ff', label: 'B级 - 初级达人' },
    C: { color: '#52c41a', label: 'C级 - 素人达人' },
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

  if (!detail) {
    return <div style={{ padding: 24 }}>加载中...</div>;
  }

  const cooperationList = detail.cooperations || [];
  const scoreList = detail.scores || [];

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
      </div>

      <Row gutter={[16, 16]}>
        <Col span={8}>
          <Card bordered={false} className="mb-16">
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <Avatar 
                size={80} 
                style={{ backgroundColor: levelMap[detail.level]?.color, fontSize: 32 }}
              >
                {detail.nickname.charAt(0)}
              </Avatar>
              <Title level={4} style={{ marginTop: 16, marginBottom: 8 }}>
                {detail.nickname}
              </Title>
              <Space>
                <Tag color={levelMap[detail.level]?.color}>
                  {detail.level}级达人
                </Tag>
                <Tag color="blue">{detail.platform}</Tag>
              </Space>
            </div>

            <Divider />

            <Row gutter={[8, 8]}>
              <Col span={12} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 24, fontWeight: 600, color: '#1890ff' }}>
                  {detail.followers >= 10000 
                    ? `${(detail.followers / 10000).toFixed(1)}万` 
                    : detail.followers.toLocaleString()}
                </div>
                <div style={{ fontSize: 12, color: '#999' }}>粉丝数</div>
              </Col>
              <Col span={12} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 24, fontWeight: 600, color: '#52c41a' }}>
                  {detail.totalCooperations}
                </div>
                <div style={{ fontSize: 12, color: '#999' }}>合作次数</div>
              </Col>
            </Row>

            <Divider />

            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 13, color: '#666', marginBottom: 8 }}>综合评分</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <Rate disabled value={detail.avgScore} count={5} />
                <span style={{ fontSize: 20, fontWeight: 600, color: '#fa8c16' }}>
                  {detail.avgScore.toFixed(1)}
                </span>
              </div>
            </div>
          </Card>

          <Card bordered={false} title="联系方式">
            <Descriptions column={1} size="small">
              <Descriptions.Item label="联系电话">
                {detail.phone || '未填写'}
              </Descriptions.Item>
              <Descriptions.Item label="微信号">
                {detail.wechat || '未填写'}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          <Card bordered={false} title="收款信息" style={{ marginTop: 16 }}>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="开户银行">
                {detail.bankName || '未填写'}
              </Descriptions.Item>
              <Descriptions.Item label="银行账号">
                {detail.bankAccount || '未填写'}
              </Descriptions.Item>
              <Descriptions.Item label="开户人">
                {detail.accountName || '未填写'}
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        <Col span={16}>
          <Card bordered={false}>
            <Tabs defaultActiveKey="cooperations">
              <TabPane tab="历史合作" key="cooperations">
                <List
                  dataSource={cooperationList}
                  renderItem={(item: Cooperation) => (
                    <List.Item
                      actions={[
                        <Button 
                          type="link" 
                          size="small"
                          onClick={() => navigate(`/cooperations/${item.id}`)}
                        >
                          查看详情
                        </Button>,
                        item.status === 'completed' && user?.role === 'business' && (
                          <Button 
                            type="link" 
                            size="small"
                            icon={<StarOutlined />}
                            onClick={() => handleScore(item)}
                          >
                            评分
                          </Button>
                        ),
                      ].filter(Boolean) as any[]}
                    >
                      <List.Item.Meta
                        title={
                          <Space>
                            <span style={{ fontWeight: 500 }}>{item.mainProject}</span>
                            <Tag color={statusMap[item.status]?.color}>
                              {statusMap[item.status]?.text}
                            </Tag>
                          </Space>
                        }
                        description={
                          <Space size={16}>
                            <Text type="secondary">门店：{item.expectedStore}</Text>
                            <Text type="secondary">预算：¥{item.budget?.toLocaleString() || '-'}</Text>
                            <Text type="secondary">
                              创建：{dayjs(item.createdAt).format('YYYY-MM-DD')}
                            </Text>
                          </Space>
                        }
                      />
                    </List.Item>
                  )}
                />
                {cooperationList.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: '#999' }}>
                    暂无合作记录
                  </div>
                )}
              </TabPane>
              <TabPane tab="合作评分" key="scores">
                <List
                  dataSource={scoreList}
                  renderItem={(item: InfluencerScore) => (
                    <List.Item>
                      <List.Item.Meta
                        avatar={<Avatar icon={<UserOutlined />} />}
                        title={
                          <Space>
                            <span>{item.businessUserName || '商务'}</span>
                            <Rate disabled value={item.score} count={5} style={{ fontSize: 14 }} />
                            <span style={{ color: '#fa8c16', fontWeight: 500 }}>
                              {item.score.toFixed(1)}
                            </span>
                          </Space>
                        }
                        description={
                          <div>
                            {item.comment && <p style={{ margin: '4px 0' }}>{item.comment}</p>}
                            <Text type="secondary" style={{ fontSize: 12 }}>
                              {dayjs(item.createdAt).format('YYYY-MM-DD HH:mm')}
                            </Text>
                          </div>
                        }
                      />
                    </List.Item>
                  )}
                />
                {scoreList.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: '#999' }}>
                    暂无评分记录
                  </div>
                )}
              </TabPane>
            </Tabs>
          </Card>
        </Col>
      </Row>

      <Modal
        title="达人合作评分"
        open={scoreModalVisible}
        onOk={handleSubmitScore}
        onCancel={() => setScoreModalVisible(false)}
        okText="提交评分"
        cancelText="取消"
        width={500}
      >
        <Form form={scoreForm} layout="vertical">
          <Divider orientation="left">综合评分</Divider>
          <Form.Item
            name="score"
            label="总体评分"
            rules={[{ required: true, message: '请给出总体评分' }]}
          >
            <Rate />
          </Form.Item>

          <Divider orientation="left">分项评分</Divider>
          <Form.Item name="contentQuality" label="内容质量">
            <Rate />
          </Form.Item>
          <Form.Item name="cooperationAttitude" label="合作态度">
            <Rate />
          </Form.Item>
          <Form.Item name="deliveryTimeliness" label="交付时效">
            <Rate />
          </Form.Item>
          <Form.Item name="conversionEffect" label="转化效果">
            <Rate />
          </Form.Item>

          <Divider orientation="left">评价内容</Divider>
          <Form.Item name="comment" label="评价说明">
            <Input.TextArea rows={3} placeholder="请输入评价内容" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default InfluencerDetailPage;
