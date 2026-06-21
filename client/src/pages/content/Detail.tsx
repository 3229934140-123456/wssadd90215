import React, { useEffect, useState } from 'react';
import { 
  Card, Descriptions, Tag, Button, Space, Typography, 
  Row, Col, Image, List, Avatar, Divider, Modal, Input, message,
  Form, InputNumber, Statistic
} from 'antd';
import { 
  ArrowLeftOutlined, CheckOutlined, CloseOutlined,
  FileTextOutlined, BankOutlined, UserOutlined, EditOutlined
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { useUserStore } from '../../store/userStore';
import { contentApi } from '../../api/content';
import { cooperationApi } from '../../api/cooperation';
import dayjs from 'dayjs';
import type { ContentRecord, Cooperation, PaymentInfo } from '../../types';

const { Title, Text } = Typography;

const normalizeUrls = (value: string[] | string | undefined | null): string[] => {
  if (Array.isArray(value)) {
    return value.filter((item) => typeof item === 'string' && item.trim() !== '');
  }
  if (typeof value === 'string' && value.trim() !== '') {
    return [value];
  }
  return [];
};

const normalizePaymentInfo = (value: any): PaymentInfo => {
  if (value && typeof value === 'object') {
    return {
      bankName: value.bankName || '',
      bankAccount: value.bankAccount || '',
      accountName: value.accountName || '',
    };
  }
  return {
    bankName: '',
    bankAccount: '',
    accountName: '',
  };
};

const formatBankAccount = (account: string): string => {
  if (!account) return '';
  return account.replace(/\s/g, '').replace(/(\d{4})(?=\d)/g, '$1 ');
};

const isValidHttpUrl = (url: string): boolean => {
  return /^https?:\/\//i.test(url);
};

const ContentDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<ContentRecord | null>(null);
  const [cooperation, setCooperation] = useState<Cooperation | null>(null);
  const [statsModalVisible, setStatsModalVisible] = useState(false);
  const [statsForm] = Form.useForm<{ playCount: number; impressions: number }>();

  useEffect(() => {
    if (id) {
      fetchDetail();
    }
  }, [id]);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const data = await contentApi.getContent(id!);
      setDetail(data);
      
      if (data.cooperationId) {
        const coop = await cooperationApi.getCooperation(data.cooperationId);
        setCooperation(coop);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    try {
      await contentApi.approveContent(id!, {
        reviewerUserId: user!.id,
        cooperationId: detail!.cooperationId,
      });
      message.success('已通过');
      fetchDetail();
    } catch (e) {
      message.error('操作失败');
    }
  };

  const handleReject = () => {
    Modal.confirm({
      title: '确认拒绝',
      content: (
        <Input.TextArea 
          rows={3} 
          placeholder="请输入拒绝原因"
          id="rejectReason"
        />
      ),
      onOk: async () => {
        const reason = (document.getElementById('rejectReason') as HTMLTextAreaElement)?.value;
        try {
          await contentApi.rejectContent(id!, {
            reviewerUserId: user!.id,
            reviewRemark: reason || '内容不符合要求',
            cooperationId: detail!.cooperationId,
          });
          message.success('已拒绝');
          fetchDetail();
        } catch (e) {
          message.error('操作失败');
        }
      },
    });
  };

  const handleOpenStatsModal = () => {
    statsForm.setFieldsValue({
      playCount: detail?.playCount || 0,
      impressions: detail?.impressions || 0,
    });
    setStatsModalVisible(true);
  };

  const handleUpdateStats = async () => {
    try {
      const values = await statsForm.validateFields();
      await contentApi.updateStats(id!, values);
      message.success('统计数据更新成功');
      setStatsModalVisible(false);
      fetchDetail();
    } catch (e: any) {
      if (e?.errorFields) {
        return;
      }
      message.error('更新失败');
    }
  };

  const canEditStats = (): boolean => {
    if (!user || !detail) return false;
    if (user.role === 'marketing' || user.role === 'supervisor') return true;
    if (detail.createdBy === user.id) return true;
    return false;
  };

  const statusMap: Record<string, { text: string; color: string }> = {
    pending: { text: '待验收', color: 'warning' },
    approved: { text: '已通过', color: 'success' },
    rejected: { text: '已拒绝', color: 'error' },
  };

  const levelMap: Record<string, string> = {
    S: '#f5222d',
    A: '#fa8c16',
    B: '#1890ff',
    C: '#52c41a',
  };

  if (!detail) {
    return <div style={{ padding: 24 }}>加载中...</div>;
  }

  const screenshotUrls = normalizeUrls(detail.screenshotUrls);
  const quoteUrls = normalizeUrls(detail.quoteUrls);
  const paymentInfo = normalizePaymentInfo(detail.paymentInfo);
  const hasPaymentInfo = !!(paymentInfo.bankName || paymentInfo.bankAccount || paymentInfo.accountName);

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
        <div className="flex justify-between items-center">
          <Space>
            <Title level={4} style={{ margin: 0 }}>{detail.title}</Title>
            <Tag color={statusMap[detail.status]?.color}>
              {statusMap[detail.status]?.text}
            </Tag>
          </Space>
          {detail.status === 'pending' && user?.role === 'marketing' && (
            <Space>
              <Button type="primary" icon={<CheckOutlined />} onClick={handleApprove}>
                通过验收
              </Button>
              <Button danger icon={<CloseOutlined />} onClick={handleReject}>
                拒绝
              </Button>
            </Space>
          )}
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col span={16}>
          <Card bordered={false} title="内容信息" className="mb-16">
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="内容标题">{detail.title}</Descriptions.Item>
              <Descriptions.Item label="内容链接">
                <a href={detail.link} target="_blank" rel="noopener noreferrer">
                  {detail.link}
                </a>
              </Descriptions.Item>
              <Descriptions.Item label="发布时间">
                {dayjs(detail.publishTime).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="种草项目">{detail.grassProject}</Descriptions.Item>
              <Descriptions.Item label="提交时间">
                {dayjs(detail.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              {detail.reviewedAt && (
                <Descriptions.Item label="审核时间">
                  {dayjs(detail.reviewedAt).format('YYYY-MM-DD HH:mm:ss')}
                </Descriptions.Item>
              )}
              {detail.reviewRemark && (
                <Descriptions.Item label="审核备注">
                  {detail.reviewRemark}
                </Descriptions.Item>
              )}
            </Descriptions>
          </Card>

          <Card bordered={false} title="合作截图" className="mb-16">
            {screenshotUrls.length > 0 ? (
              <Image.PreviewGroup>
                <Row gutter={[12, 12]}>
                  {screenshotUrls.map((url, index) => (
                    <Col span={8} key={index}>
                      <Image
                        width="100%"
                        height={120}
                        src={url}
                        style={{ objectFit: 'cover', borderRadius: 4 }}
                      />
                    </Col>
                  ))}
                </Row>
              </Image.PreviewGroup>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: '#999' }}>
                <FileTextOutlined style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }} />
                <p>暂无截图</p>
              </div>
            )}
          </Card>

          <Card bordered={false} title="报价单">
            {quoteUrls.length > 0 ? (
              <List
                dataSource={quoteUrls}
                renderItem={(item, index) => (
                  <List.Item>
                    <List.Item.Meta
                      avatar={<FileTextOutlined style={{ fontSize: 24, color: '#1890ff' }} />}
                      title={
                        isValidHttpUrl(item) ? (
                          <a href={item} target="_blank" rel="noopener noreferrer">报价单 {index + 1}</a>
                        ) : (
                          <span>报价单 {index + 1}</span>
                        )
                      }
                      description={item}
                    />
                  </List.Item>
                )}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: '#999' }}>
                <FileTextOutlined style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }} />
                <p>暂无报价单</p>
              </div>
            )}
          </Card>
        </Col>

        <Col span={8}>
          {cooperation && (
            <Card bordered={false} title="合作信息" className="mb-16">
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <Avatar size={64} icon={<UserOutlined />} style={{ marginBottom: 12 }} />
                <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 4 }}>
                  {cooperation.influencerNickname}
                </div>
                <Tag color={levelMap[cooperation.influencerLevel]}>
                  {cooperation.influencerLevel}级达人
                </Tag>
              </div>
              <Divider style={{ margin: '12px 0' }} />
              <div style={{ fontSize: 13, color: '#666' }}>
                <p><strong>平台：</strong>{cooperation.platform}</p>
                <p><strong>项目：</strong>{cooperation.mainProject}</p>
                <p><strong>门店：</strong>{cooperation.expectedStore}</p>
                <p><strong>预算：</strong>¥{cooperation.budget?.toLocaleString() || '-'}</p>
              </div>
            </Card>
          )}

          <Card 
            bordered={false} 
            title="数据统计" 
            className="mb-16"
            extra={
              canEditStats() && (
                <Button 
                  type="text" 
                  size="small" 
                  icon={<EditOutlined />} 
                  onClick={handleOpenStatsModal}
                >
                  编辑
                </Button>
              )
            }
          >
            <Row gutter={16}>
              <Col span={12}>
                <Statistic 
                  title="播放量" 
                  value={detail.playCount || 0} 
                  valueStyle={{ color: '#1890ff' }}
                />
              </Col>
              <Col span={12}>
                <Statistic 
                  title="曝光量" 
                  value={detail.impressions || 0} 
                  valueStyle={{ color: '#52c41a' }}
                />
              </Col>
            </Row>
          </Card>

          <Card bordered={false} title="达人收款信息">
            {hasPaymentInfo ? (
              <div>
                <div style={{ marginBottom: 12 }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>开户银行</Text>
                  <div style={{ fontSize: 15, fontWeight: 500 }}>
                    <BankOutlined style={{ marginRight: 8, color: '#1890ff' }} />
                    {paymentInfo.bankName || '-'}
                  </div>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>银行账号</Text>
                  {paymentInfo.bankAccount ? (
                    <div 
                      style={{ fontSize: 15, fontWeight: 500, fontFamily: 'monospace', letterSpacing: '1px' }}
                      title={paymentInfo.bankAccount}
                      onClick={() => {
                        navigator.clipboard?.writeText(paymentInfo.bankAccount);
                        message.success('卡号已复制');
                      }}
                    >
                      {formatBankAccount(paymentInfo.bankAccount)}
                      <Text type="secondary" style={{ fontSize: 11, marginLeft: 8, fontWeight: 'normal' }}>点击复制</Text>
                    </div>
                  ) : (
                    <div style={{ fontSize: 15, fontWeight: 500 }}>-</div>
                  )}
                </div>
                <div>
                  <Text type="secondary" style={{ fontSize: 12 }}>开户人</Text>
                  <div style={{ fontSize: 15, fontWeight: 500 }}>
                    <UserOutlined style={{ marginRight: 8, color: '#1890ff' }} />
                    {paymentInfo.accountName || '-'}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: '#999' }}>
                <BankOutlined style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }} />
                <p>暂无收款信息</p>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      <Modal
        title="编辑数据统计"
        open={statsModalVisible}
        onOk={handleUpdateStats}
        onCancel={() => setStatsModalVisible(false)}
        destroyOnClose
      >
        <Form form={statsForm} layout="vertical">
          <Form.Item
            name="playCount"
            label="播放量"
            rules={[{ required: true, message: '请输入播放量' }]}
          >
            <InputNumber 
              min={0} 
              style={{ width: '100%' }} 
              placeholder="请输入播放量" 
            />
          </Form.Item>
          <Form.Item
            name="impressions"
            label="曝光量"
            rules={[{ required: true, message: '请输入曝光量' }]}
          >
            <InputNumber 
              min={0} 
              style={{ width: '100%' }} 
              placeholder="请输入曝光量" 
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ContentDetailPage;
