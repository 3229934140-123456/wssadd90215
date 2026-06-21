import React, { useEffect, useState } from 'react';
import { 
  Card, Descriptions, Tag, Button, Space, Timeline, Typography, 
  Divider, Row, Col, Statistic, Modal, Form, Input, message, Tabs, 
  Table, List, Avatar, Select, Alert
} from 'antd';
import { 
  ArrowLeftOutlined, CheckOutlined, CloseOutlined, 
  EditOutlined, PlayCircleOutlined, DollarOutlined,
  FileTextOutlined, UserOutlined
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { useUserStore } from '../../store/userStore';
import { cooperationApi } from '../../api/cooperation';
import { contentApi } from '../../api/content';
import { performanceApi } from '../../api/performance';
import { commissionApi } from '../../api/commission';
import { contractApi } from '../../api/contract';
import dayjs from 'dayjs';
import type { Cooperation, ContentRecord, PerformanceDaily, TransactionOrder, CommissionApproval } from '../../types';

const { Title, Text } = Typography;
const { TabPane } = Tabs;
const { Option } = Select;

const CooperationDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<Cooperation | null>(null);
  const [approveModalVisible, setApproveModalVisible] = useState(false);
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [approveForm] = Form.useForm();
  const [rejectForm] = Form.useForm();
  const [commissionCalc, setCommissionCalc] = useState<any>(null);

  useEffect(() => {
    if (id) {
      fetchDetail();
    }
  }, [id]);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const data = await cooperationApi.getCooperation(id!);
      setDetail(data);
    } catch (e) {
      message.error('加载详情失败');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = () => {
    approveForm.setFieldsValue({
      budget: detail?.quote,
      settlementMethod: 'base_plus_commission',
      remark: '',
    });
    setApproveModalVisible(true);
  };

  const handleSubmitApprove = async () => {
    try {
      const values = await approveForm.validateFields();
      await cooperationApi.approveCooperation(id!, {
        ...values,
        supervisorUserId: user?.id,
      });
      message.success('审批通过');
      setApproveModalVisible(false);
      fetchDetail();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('审批失败');
    }
  };

  const handleSubmitReject = async () => {
    try {
      const values = await rejectForm.validateFields();
      await cooperationApi.rejectCooperation(id!, {
        reason: values.reason,
        supervisorUserId: user?.id,
      });
      message.success('已拒绝');
      setRejectModalVisible(false);
      fetchDetail();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('操作失败');
    }
  };

  const handleStart = async () => {
    try {
      await cooperationApi.startCooperation(id!);
      message.success('已开始合作');
      fetchDetail();
    } catch (e) {
      message.error('操作失败');
    }
  };

  const handleCalculateCommission = async () => {
    try {
      const data = await contractApi.calculateCommission(id!);
      setCommissionCalc(data);
    } catch (e) {
      message.error('计算失败');
    }
  };

  const handleCreateCommission = async () => {
    if (!commissionCalc) return;
    try {
      await commissionApi.createApproval({
        cooperationId: id!,
        baseFee: commissionCalc.baseFee,
        visitReward: commissionCalc.visitReward,
        commission: commissionCalc.commission,
        viralReward: commissionCalc.viralReward,
        deduction: 0,
        finalAmount: commissionCalc.totalAmount,
        isAbnormal: commissionCalc.isAbnormal,
        abnormalReason: commissionCalc.abnormalReason,
      });
      message.success('已创建佣金审批');
      fetchDetail();
    } catch (e) {
      message.error('创建失败');
    }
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

  const settlementMethodMap: Record<string, string> = {
    base_fee: '基础费',
    commission: '纯佣金',
    base_plus_commission: '基础费+佣金',
  };

  const contentStatusMap: Record<string, { text: string; color: string }> = {
    pending: { text: '待验收', color: 'warning' },
    approved: { text: '已通过', color: 'success' },
    rejected: { text: '已拒绝', color: 'error' },
  };

  const orderStatusMap: Record<string, { text: string; color: string }> = {
    pending: { text: '待付款', color: 'default' },
    paid: { text: '已付款', color: 'processing' },
    completed: { text: '已完成', color: 'success' },
    refunded: { text: '已退款', color: 'error' },
  };

  const performanceColumns = [
    { title: '日期', dataIndex: 'date', key: 'date', width: 110 },
    { title: '预约', dataIndex: 'appointments', key: 'appointments', width: 80 },
    { title: '到院', dataIndex: 'visits', key: 'visits', width: 80 },
    { title: '成交', dataIndex: 'transactions', key: 'transactions', width: 80 },
    { 
      title: '成交金额', 
      dataIndex: 'transactionAmount', 
      key: 'transactionAmount',
      render: (v: number) => `¥${v.toLocaleString()}`,
    },
    { title: '退款', dataIndex: 'refunds', key: 'refunds', width: 80 },
    { 
      title: '退款金额', 
      dataIndex: 'refundAmount', 
      key: 'refundAmount',
      render: (v: number) => `¥${v.toLocaleString()}`,
    },
  ];

  const orderColumns = [
    { title: '订单号', dataIndex: 'orderNo', key: 'orderNo' },
    { title: '客户', dataIndex: 'customerName', key: 'customerName' },
    { title: '项目', dataIndex: 'projectName', key: 'projectName' },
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
      render: (v: string) => <Tag color={orderStatusMap[v]?.color}>{orderStatusMap[v]?.text}</Tag>,
    },
    { 
      title: '归因证据', 
      dataIndex: 'attributionEvidence', 
      key: 'attributionEvidence',
      render: (v: string) => v || <Text type="secondary">暂无</Text>,
    },
  ];

  if (!detail) {
    return <div style={{ padding: 24 }}>加载中...</div>;
  }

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
            <Title level={4} style={{ margin: 0 }}>
              {detail.influencerNickname}
            </Title>
            <Tag color={levelMap[detail.influencerLevel]}>
              {detail.influencerLevel}级
            </Tag>
            <Tag color="blue">{detail.platform}</Tag>
            <Tag color={statusMap[detail.status]?.color}>
              {statusMap[detail.status]?.text}
            </Tag>
          </Space>
          <Space>
            {detail.status === 'draft' && user?.role === 'business' && (
              <Button icon={<EditOutlined />}>
                编辑
              </Button>
            )}
            {detail.status === 'pending_approval' && user?.role === 'supervisor' && (
              <>
                <Button type="primary" icon={<CheckOutlined />} onClick={handleApprove}>
                  通过
                </Button>
                <Button danger icon={<CloseOutlined />} onClick={() => setRejectModalVisible(true)}>
                  拒绝
                </Button>
              </>
            )}
            {detail.status === 'approved' && user?.role === 'business' && (
              <Button type="primary" icon={<PlayCircleOutlined />} onClick={handleStart}>
                开始合作
              </Button>
            )}
            {(detail.status === 'content_approved' || detail.status === 'in_progress') && user?.role === 'business' && !detail.commission && (
              <Button type="primary" icon={<DollarOutlined />} onClick={handleCalculateCommission}>
                发起结算
              </Button>
            )}
          </Space>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col span={16}>
          <Card bordered={false} title="合作详情" className="mb-16">
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="合作项目">{detail.mainProject}</Descriptions.Item>
              <Descriptions.Item label="预计门店">{detail.expectedStore}</Descriptions.Item>
              <Descriptions.Item label="达人报价">¥{detail.quote.toLocaleString()}</Descriptions.Item>
              <Descriptions.Item label="审批预算">
                {detail.budget ? `¥${detail.budget.toLocaleString()}` : '待审批'}
              </Descriptions.Item>
              <Descriptions.Item label="结算方式">
                {detail.settlementMethod ? settlementMethodMap[detail.settlementMethod] : '待审批'}
              </Descriptions.Item>
              <Descriptions.Item label="商务负责人">{detail.businessUserName}</Descriptions.Item>
              <Descriptions.Item label="审批主管">
                {detail.supervisorUserName || '待分配'}
              </Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {dayjs(detail.createdAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
              {detail.submittedAt && (
                <Descriptions.Item label="提交时间">
                  {dayjs(detail.submittedAt).format('YYYY-MM-DD HH:mm')}
                </Descriptions.Item>
              )}
              {detail.approvedAt && (
                <Descriptions.Item label="审批时间">
                  {dayjs(detail.approvedAt).format('YYYY-MM-DD HH:mm')}
                </Descriptions.Item>
              )}
              <Descriptions.Item label="备注" span={2}>
                {detail.remark || '-'}
              </Descriptions.Item>
              {detail.rejectionReason && (
                <Descriptions.Item label="拒绝原因" span={2}>
                  <Text type="danger">{detail.rejectionReason}</Text>
                </Descriptions.Item>
              )}
            </Descriptions>
          </Card>

          <Card bordered={false} title="合作进程">
            <Timeline
              items={[
                {
                  color: 'green',
                  children: (
                    <div>
                      <p style={{ margin: 0, fontWeight: 500 }}>创建合作申请</p>
                      <p style={{ color: '#999', fontSize: 12, margin: 0 }}>
                        {dayjs(detail.createdAt).format('YYYY-MM-DD HH:mm')} · {detail.businessUserName}
                      </p>
                    </div>
                  ),
                },
                detail.submittedAt && {
                  color: 'blue',
                  children: (
                    <div>
                      <p style={{ margin: 0, fontWeight: 500 }}>提交审批</p>
                      <p style={{ color: '#999', fontSize: 12, margin: 0 }}>
                        {dayjs(detail.submittedAt).format('YYYY-MM-DD HH:mm')}
                      </p>
                    </div>
                  ),
                },
                detail.approvedAt && {
                  color: detail.status === 'rejected' ? 'red' : 'green',
                  children: (
                    <div>
                      <p style={{ margin: 0, fontWeight: 500 }}>
                        {detail.status === 'rejected' ? '申请被拒绝' : '申请已通过'}
                      </p>
                      <p style={{ color: '#999', fontSize: 12, margin: 0 }}>
                        {dayjs(detail.approvedAt).format('YYYY-MM-DD HH:mm')} · {detail.supervisorUserName}
                      </p>
                    </div>
                  ),
                },
                (detail.status === 'in_progress' || detail.status === 'content_submitted' || detail.status === 'content_approved' || detail.status === 'settling' || detail.status === 'completed') && {
                  color: 'green',
                  children: (
                    <div>
                      <p style={{ margin: 0, fontWeight: 500 }}>合作进行中</p>
                    </div>
                  ),
                },
                (detail.status === 'content_submitted' || detail.status === 'content_approved' || detail.status === 'settling' || detail.status === 'completed') && {
                  color: detail.status === 'content_approved' || detail.status === 'settling' || detail.status === 'completed' ? 'green' : 'blue',
                  children: (
                    <div>
                      <p style={{ margin: 0, fontWeight: 500 }}>
                        {detail.status === 'content_approved' || detail.status === 'settling' || detail.status === 'completed' ? '内容已验收' : '内容已提交，待验收'}
                      </p>
                    </div>
                  ),
                },
                (detail.status === 'settling' || detail.status === 'completed') && {
                  color: detail.status === 'completed' ? 'green' : 'blue',
                  children: (
                    <div>
                      <p style={{ margin: 0, fontWeight: 500 }}>
                        {detail.status === 'completed' ? '已完成结算' : '结算中'}
                      </p>
                    </div>
                  ),
                },
              ].filter(Boolean) as any[]}
            />
          </Card>
        </Col>

        <Col span={8}>
          <Card bordered={false} title="达人信息" className="mb-16">
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <Avatar size={64} icon={<UserOutlined />} style={{ marginBottom: 12 }} />
              <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 4 }}>
                {detail.influencerNickname}
              </div>
              <Tag color={levelMap[detail.influencerLevel]}>
                {detail.influencerLevel}级达人
              </Tag>
            </div>
            <Divider style={{ margin: '12px 0' }} />
            <div style={{ fontSize: 13, color: '#666' }}>
              <p><strong>平台：</strong>{detail.platform}</p>
            </div>
          </Card>

          {detail.commission && (
            <Card bordered={false} title="佣金审批" className="mb-16">
              <div>
                <Statistic 
                  title="预估佣金" 
                  value={detail.commission.finalAmount} 
                  precision={0}
                  prefix="¥"
                  valueStyle={{ fontSize: 20 }}
                />
                {detail.commission.isAbnormal && (
                  <Tag color="red" style={{ marginTop: 8 }}>
                    异常：{detail.commission.abnormalReason}
                  </Tag>
                )}
                {detail.commission.viralRewardReason && (
                  <div style={{ marginTop: 8 }}>
                    <Tag color="purple">
                      {detail.commission.viralRewardTriggered ? '已触发' : '未触发'}
                    </Tag>
                    <Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>
                      爆单奖励：{detail.commission.viralRewardReason}
                    </Text>
                  </div>
                )}
                {detail.commission.overallStatus === 'rejected' && (
                  <Alert
                    message="佣金审批未通过"
                    type="error"
                    showIcon
                    style={{ marginTop: 12 }}
                  />
                )}
                {detail.commission.paymentStatus === 'processing' && (
                  <Alert
                    message="已审批，付款中"
                    type="info"
                    showIcon
                    style={{ marginTop: 12 }}
                  />
                )}
                {detail.commission.paymentStatus === 'paid' && (
                  <Alert
                    message="付款完成"
                    type="success"
                    showIcon
                    style={{ marginTop: 12 }}
                    description={
                      <div style={{ fontSize: 12, lineHeight: 1.8 }}>
                        {detail.commission.paymentTime && (
                          <div>付款时间：{dayjs(detail.commission.paymentTime).format('YYYY-MM-DD HH:mm')}</div>
                        )}
                        {detail.commission.paidAmount !== undefined && (
                          <div>实付金额：¥{detail.commission.paidAmount.toLocaleString()}</div>
                        )}
                        {detail.commission.paymentVoucher && (
                          <div>凭证：<a href={detail.commission.paymentVoucher} target="_blank" rel="noopener noreferrer">查看凭证</a></div>
                        )}
                        {detail.commission.paymentRemark && (
                          <div>备注：{detail.commission.paymentRemark}</div>
                        )}
                      </div>
                    }
                  />
                )}
                <Button 
                  type="link" 
                  block 
                  style={{ marginTop: 12 }}
                  onClick={() => navigate(`/commissions/${detail.commission!.id}`)}
                >
                  查看详情
                </Button>
              </div>
            </Card>
          )}

          <Card bordered={false} title="业绩概览">
            <Row gutter={[8, 8]}>
              <Col span={12}>
                <div style={{ textAlign: 'center', padding: '12px 0', background: '#f5f5f5', borderRadius: 4 }}>
                  <div style={{ fontSize: 20, fontWeight: 600, color: '#1890ff' }}>
                    {(detail.performance || []).reduce((sum: number, p: any) => sum + (p.appointments || 0), 0)}
                  </div>
                  <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>预约</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ textAlign: 'center', padding: '12px 0', background: '#f5f5f5', borderRadius: 4 }}>
                  <div style={{ fontSize: 20, fontWeight: 600, color: '#52c41a' }}>
                    {(detail.performance || []).reduce((sum: number, p: any) => sum + (p.visits || 0), 0)}
                  </div>
                  <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>到院</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ textAlign: 'center', padding: '12px 0', background: '#f5f5f5', borderRadius: 4 }}>
                  <div style={{ fontSize: 20, fontWeight: 600, color: '#fa8c16' }}>
                    {(detail.performance || []).reduce((sum: number, p: any) => sum + (p.transactions || 0), 0)}
                  </div>
                  <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>成交</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ textAlign: 'center', padding: '12px 0', background: '#f5f5f5', borderRadius: 4 }}>
                  <div style={{ fontSize: 18, fontWeight: 600, color: '#722ed1' }}>
                    ¥{(detail.performance || []).reduce((sum: number, p: any) => sum + (p.transactionAmount || 0), 0).toLocaleString()}
                  </div>
                  <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>成交金额</div>
                </div>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>

      <Card bordered={false} style={{ marginTop: 16 }}>
        <Tabs defaultActiveKey="content">
          <TabPane tab="内容记录" key="content">
            {detail.contents && detail.contents.length > 0 ? (
              <List
                dataSource={detail.contents}
                renderItem={(item: ContentRecord) => (
                  <List.Item
                    actions={[
                      <Button 
                        type="link" 
                        size="small"
                        onClick={() => navigate(`/contents/${item.id}`)}
                      >
                        查看详情
                      </Button>
                    ]}
                  >
                    <List.Item.Meta
                      title={
                        <Space>
                          <span>{item.title}</span>
                          <Tag color={contentStatusMap[item.status]?.color}>
                            {contentStatusMap[item.status]?.text}
                          </Tag>
                        </Space>
                      }
                      description={
                        <Space size={16}>
                          <Text type="secondary">种草项目：{item.grassProject}</Text>
                          <Text type="secondary">发布时间：{dayjs(item.publishTime).format('YYYY-MM-DD')}</Text>
                        </Space>
                      }
                    />
                  </List.Item>
                )}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: '#999' }}>
                <FileTextOutlined style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }} />
                <p>暂无内容记录</p>
              </div>
            )}
          </TabPane>
          <TabPane tab="业绩数据" key="performance">
            <Table
              rowKey="id"
              dataSource={detail.performance || []}
              columns={performanceColumns}
              pagination={false}
              size="small"
            />
          </TabPane>
          <TabPane tab="成交订单" key="orders">
            <Table
              rowKey="id"
              dataSource={detail.orders || []}
              columns={orderColumns}
              pagination={false}
              size="small"
            />
          </TabPane>
        </Tabs>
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
        <Form form={approveForm} layout="vertical">
          <Form.Item label="审批预算" name="budget" rules={[{ required: true, message: '请输入预算' }]}>
            <Input type="number" prefix="¥" />
          </Form.Item>
          <Form.Item label="结算方式" name="settlementMethod" rules={[{ required: true, message: '请选择结算方式' }]}>
            <Select placeholder="请选择结算方式">
              <Option value="base_fee">基础费</Option>
              <Option value="commission">纯佣金</Option>
              <Option value="base_plus_commission">基础费+佣金</Option>
            </Select>
          </Form.Item>
          <Form.Item label="备注" name="remark">
            <Input.TextArea rows={3} />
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
          <Form.Item label="拒绝原因" name="reason" rules={[{ required: true, message: '请输入拒绝原因' }]}>
            <Input.TextArea rows={4} placeholder="请输入拒绝原因" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="佣金预估"
        open={!!commissionCalc}
        onOk={handleCreateCommission}
        onCancel={() => setCommissionCalc(null)}
        okText="确认创建审批"
        cancelText="取消"
        width={400}
      >
        {commissionCalc && (
          <div>
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="基础费">¥{commissionCalc.baseFee.toLocaleString()}</Descriptions.Item>
              <Descriptions.Item label="到院奖励">¥{commissionCalc.visitReward.toLocaleString()}（{commissionCalc.totalVisits}人到院）</Descriptions.Item>
              <Descriptions.Item label="成交佣金">¥{commissionCalc.commission.toLocaleString()}</Descriptions.Item>
              <Descriptions.Item label="爆单奖励">¥{commissionCalc.viralReward.toLocaleString()}</Descriptions.Item>
              <Descriptions.Item label="合计" style={{ fontWeight: 600 }}>
                <span style={{ color: '#f5222d', fontSize: 18, fontWeight: 600 }}>
                  ¥{commissionCalc.totalAmount.toLocaleString()}
                </span>
              </Descriptions.Item>
            </Descriptions>
            {commissionCalc.isAbnormal && (
              <div style={{ marginTop: 12, padding: 12, background: '#fff2f0', border: '1px solid #ffccc7', borderRadius: 4 }}>
                <Text type="danger" strong>⚠️ 异常提醒</Text>
                <p style={{ marginTop: 8, marginBottom: 0, color: '#cf1322' }}>
                  {commissionCalc.abnormalReason}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default CooperationDetailPage;
