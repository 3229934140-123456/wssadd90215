import React, { useState, useEffect } from 'react';
import { Card, Form, Select, Button, Typography, message } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { userApi } from '../api/user';
import { useUserStore } from '../store/userStore';
import type { User } from '../types';

const { Title, Text } = Typography;

const LoginPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setUser } = useUserStore();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const data = await userApi.getUsers();
      setUsers(data);
    } catch (e) {
      message.error('加载用户列表失败');
    }
  };

  const handleLogin = async (values: { userId: string }) => {
    setLoading(true);
    try {
      const user = await userApi.login(values.userId);
      setUser(user);
      localStorage.setItem('userId', user.id);
      message.success('登录成功');
      navigate('/dashboard');
    } catch (e) {
      message.error('登录失败');
    } finally {
      setLoading(false);
    }
  };

  const roleMap: Record<string, string> = {
    business: '商务',
    supervisor: '主管',
    marketing: '市场',
    store: '门店',
    finance: '财务',
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    }}>
      <Card
        style={{ width: 400, boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}
        bordered={false}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>💄</div>
          <Title level={3} style={{ marginBottom: 8 }}>医美达人协作平台</Title>
          <Text type="secondary">企业微信应用 · 商务团队专属</Text>
        </div>

        <Form layout="vertical" onFinish={handleLogin}>
          <Form.Item
            label="选择登录用户"
            name="userId"
            rules={[{ required: true, message: '请选择用户' }]}
          >
            <Select
              placeholder="请选择登录身份"
              size="large"
              loading={loading}
              suffixIcon={<UserOutlined />}
            >
              {users.map(user => (
                <Select.Option key={user.id} value={user.id}>
                  <span>{user.name}</span>
                  <span style={{ color: '#999', marginLeft: 8 }}>
                    {roleMap[user.role]} · {user.department}
                  </span>
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              size="large" 
              block
              loading={loading}
            >
              登录
            </Button>
          </Form.Item>
        </Form>

        <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            提示：这是演示系统，选择不同角色可体验不同功能模块
          </Text>
        </div>
      </Card>
    </div>
  );
};

export default LoginPage;
