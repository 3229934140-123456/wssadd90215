import React, { useEffect, useState } from 'react';
import { 
  Card, Descriptions, Tag, Button, Space, Typography, 
  Row, Col, Steps, Divider, List, Avatar, Alert, Modal, Form, Input, message
} from 'antd';
import { 
  ArrowLeftOutlined, CheckOutlined, CloseOutlined,
  DollarOutlined, UserOutlined, WarningOutlined
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { useUserStore } from '../../store/userStore';
import { commissionApi } from '../../api/commission';
import { cooperationApi } from '../../api/cooperation';
import dayjs from 'dayjs';
import type { CommissionApproval, Cooperation, ApprovalStep } from '../../types';

const { Title, Text } = Typography;

const CommissionDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<CommissionApproval | null>(null);
  const [cooperation, setCooperation] = useState<Cooperation | null>(null);
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectForm] = Form.useForm();

  useEffect(() => {
    if (id) {
      fetchDetail();
    }
  }, [id]);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const data = await commissionApi.getApproval(id!);
      setDetail(data);
      
      if (data.cooperationId) {
        const coop = await cooperationApi.getCooperation(data.cooperationId);
        setCooperation(coop);
      }
    } catch (e) {
      message.error('加载详情失败');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    try {
      if (user?.role === 'marketing' && detail?.currentStep === 'marketing') {
        await commissionApi.approveMarketing(detail.id, { userId: user.id });
      } else if (user?.role === 'store' && detail?.currentStep === 'store') {
        await commissionApi.approveStore(detail.id, { userId: user.id });
      } else if (user?.role === 'finance' && detail?.currentStep === 'finance') {
        await commissionApi.approveFinance(detail.id, { userId: user.id });
      }
      message.success('审批通过');
      fetchDetail();
    } catch (e) {
      message.error('操作失败');
    }
  };

  const handleSubmitReject = async () => {
    try {
      const values = await rejectForm.validateFields();
      let step: ApprovalStep = 'marketing';
      if (user?.role === 'store') step = 'store';
      if (user?.role === 'finance') step = 'finance';
      
      await commissionApi.reject(detail!.id, {
        userId: user!.id,
        remark: values.reason,
        step,
      });
      message.success('已拒绝');
      setRejectModalVisible(false);
      fetchDetail();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('操作失败');
    }
  };

  const handlePay = async () => {
    Modal.confirm({
      title: '确认付款',
      content: '确认已完成付款吗？',
      onOk: async () => {
        try {
          await commissionApi.pay(detail!.id, {});
          message.success('已标记为已支付');
          fetchDetail();
        } catch (e) {
          message.error('操作失败');
        }
      },
    });
  };

  const canApprove = () => {
    if (!detail || detail.overallStatus !== 'pending') return false;
    if (user?.role === 'marketing' && detail.currentStep === 'marketing') return true;
    if (user?.role === 'store' && detail.currentStep === 'store') return true;
    if (user?.role === 'finance' && detail.currentStep === 'finance') return true;
    return false;
  };

  const overallStatusMap: Record<string, { text: string; color: string }> = {
    pending: { text: '审批中', color: 'processing' },
    approved: { text: '已通过', color: 'success' },
    rejected: { text: '已拒绝', color: 'error' },
    paid: { text: '已支付', color: 'success' },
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

  const stepItems = [
    { 
      title: '市场确认', 
      description: detail.marketingAt ? dayjs(detail.marketingAt).format('MM-DD HH:mm') : '',
      status: (detail.marketingStatus === 'approved' ? 'finish' : detail.marketingStatus === 'rejected' ? 'error' : 'wait') as 'finish' | 'error' | 'wait',
    },
    { 
      title: '门店确认', 
      description: detail.storeAt ? dayjs(detail.storeAt).format('MM-DD HH:mm') : '',
      status: (detail.storeStatus === 'approved' ? 'finish' : detail.storeStatus === 'rejected' ? 'error' : 'wait') as 'finish' | 'error' | 'wait',
    },
    { 
      title: '财务确认', 
      description: detail.financeAt ? dayjs(detail.financeAt).format('MM-DD HH:mm') : '',
      status: (detail.financeStatus === 'approved' ? 'finish' : detail.financeStatus === 'rejected' ? 'error' : 'wait') as 'finish' | 'error' | 'wait',
    },
  ];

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
            <Title level={4} style={{ margin: 0 }}>佣金审批详情</Title>
            <Tag color={overallStatusMap[detail.overallStatus]?.color}>
              {overallStatusMap[detail.overallStatus]?.text}
            </Tag>
            {detail.isAbnormal && (
              <Tag color="red" icon={<WarningOutlined />}>异常</Tag>
            )}
          </Space>
          <Space>
            {canApprove() && (
              <>
                <Button type="primary" icon={<CheckOutlined />} onClick={handleApprove}>
                  通过
                </Button>
                <Button danger icon={<CloseOutlined />} onClick={() => setRejectModalVisible(true)}>
                  拒绝
                </Button>
              </>
            )}
            {user?.role === 'finance' && detail.overallStatus === 'approved' && detail.paymentStatus === 'processing' && (
              <Button type="primary" icon={<DollarOutlined />} onClick={handlePay}>
                确认付款
              </Button>
            )}
          </Space>
        </div>
      </div>

      {detail.isAbnormal && detail.abnormalReason && (
        <Alert
          message="异常提醒"
          description={detail.abnormalReason}
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}

      <Row gutter={[16, 16]}>
        <Col span={16}>
          <Card bordered={false} title="佣金明细" className="mb-16">
            <Row gutter={[16, 16]}>
              <Col span={6}>
                <div style={{ textAlign: 'center', padding: '20px 0', background: '#f5f5f5', borderRadius: 8 }}>
                  <div style={{ fontSize: 13, color: '#999', marginBottom: 8 }}>基础费</div>
                  <div style={{ fontSize: 22, fontWeight: 600, color: '#1890ff' }}>
                    ¥{detail.baseFee.toLocaleString()}
                  </div>
                </div>
              </Col>
              <Col span={6}>
                <div style={{ textAlign: 'center', padding: '20px 0', background: '#f5f5f5', borderRadius: 8 }}>
                  <div style={{ fontSize: 13, color: '#999', marginBottom: 8 }}>到院奖励</div>
                  <div style={{ fontSize: 22, fontWeight: 600, color: '#52c41a' }}>
                    ¥{detail.visitReward.toLocaleString()}
                  </div>
                </div>
              </Col>
              <Col span={6}>
                <div style={{ textAlign: 'center', padding: '20px 0', background: '#f5f5f5', borderRadius: 8 }}>
                  <div style={{ fontSize: 13, color: '#999', marginBottom: 8 }}>成交佣金</div>
                  <div style={{ fontSize: 22, fontWeight: 600, color: '#fa8c16' }}>
                    ¥{detail.commission.toLocaleString()}
                  </div>
                </div>
              </Col>
              <Col span={6}>
                <div style={{ textAlign: 'center', padding: '20px 0', background: '#f5f5f5', borderRadius: 8 }}>
                  <div style={{ fontSize: 13, color: '#999', marginBottom: 8 }}>爆单奖励</div>
                  <div style={{ fontSize: 22, fontWeight: 600, color: '#722ed1' }}>
                    ¥{detail.viralReward.toLocaleString()}
                  </div>
                </div>
              </Col>
            </Row>

            <Divider />

            <Descriptions column={2} size="small">
              <Descriptions.Item label="佣金总计">
                <span style={{ fontSize: 18, fontWeight: 600, color: '#f5222d' }}>
                  ¥{detail.totalAmount.toLocaleString()}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="扣除金额">
                <span style={{ color: detail.deduction > 0 ? '#ff4d4f' : '#999' }}>
                  ¥{detail.deduction.toLocaleString()}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="实付金额" span={2}>
                <span style={{ fontSize: 24, fontWeight: 700, color: '#f5222d' }}>
                  ¥{detail.finalAmount.toLocaleString()}
                </span>
              </Descriptions.Item>
            </Descriptions>
          </Card>

          <Card bordered={false} title="审批流程">
            <Steps
              direction="vertical"
              current={
                detail.overallStatus === 'rejected' ? -1 :
                detail.overallStatus === 'approved' || detail.overallStatus === 'paid' ? 3 :
                detail.currentStep === 'marketing' ? 0 :
                detail.currentStep === 'store' ? 1 : 2
              }
              status={detail.overallStatus === 'rejected' ? 'error' : 'process'}
              items={stepItems.map(item => ({
                title: item.title,
                description: (
                  <div>
                    {item.description && <div style={{ fontSize: 12, color: '#999' }}>{item.description}</div>}
                    {item.status === 'error' && (
                      <div style={{ fontSize: 12, color: '#ff4d4f', marginTop: 4 }}>
                        {detail.marketingStatus === 'rejected' && detail.marketingRemark && detail.currentStep === 'marketing' ? detail.marketingRemark :
                         detail.storeStatus === 'rejected' && detail.storeRemark && detail.currentStep === 'store' ? detail.storeRemark :
                         detail.financeStatus === 'rejected' && detail.financeRemark ? detail.financeRemark : ''}
                      </div>
                    )}
                  </div>
                ),
                status: item.status,
              }))}
            />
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
                <p><strong>商务：</strong>{cooperation.businessUserName}</p>
                <p><strong>预算：</strong>¥{cooperation.budget?.toLocaleString() || '-'}</p>
              </div>
            </Card>
          )}

          <Card bordered={false} title="付款信息">
            <Descriptions column={1} size="small">
              <Descriptions.Item label="付款状态">
                <Tag color={detail.paymentStatus === 'paid' ? 'success' : detail.paymentStatus === 'processing' ? 'processing' : 'default'}>
                  {detail.paymentStatus === 'paid' ? '已付款' : detail.paymentStatus === 'processing' ? '付款中' : detail.paymentStatus === 'failed' ? '付款失败' : '未付款'}
                </Tag>
              </Descriptions.Item>
              {detail.paymentTime && (
                <Descriptions.Item label="付款时间">
                  {dayjs(detail.paymentTime).format('YYYY-MM-DD HH:mm')}
                </Descriptions.Item>
              )}
              {detail.paymentVoucher && (
                <Descriptions.Item label="付款凭证">
                  <a href={detail.paymentVoucher} target="_blank">查看凭证</a>
                </Descriptions.Item>
              )}
            </Descriptions>
          </Card>
        </Col>
      </Row>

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
    </div>
  );
};

export default CommissionDetailPage;
