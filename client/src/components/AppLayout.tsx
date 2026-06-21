import React, { useState, useEffect } from 'react';
import { Layout, Menu, Avatar, Dropdown, Badge, Space, Button } from 'antd';
import {
  DashboardOutlined,
  TeamOutlined,
  FileTextOutlined,
  MoneyCollectOutlined,
  BarChartOutlined,
  BellOutlined,
  UserOutlined,
  SettingOutlined,
  LogoutOutlined,
  TrophyOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useUserStore } from '../store/userStore';
import { notificationApi } from '../api/notification';
import type { UserRole } from '../types';

const { Header, Sider, Content } = Layout;

interface LayoutProps {
  children: React.ReactNode;
}

const getMenuItems = (role?: UserRole) => {
  const allItems = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: '工作台',
    },
    {
      key: '/cooperations',
      icon: <FileTextOutlined />,
      label: '合作申请',
    },
    {
      key: '/contents',
      icon: <TrophyOutlined />,
      label: '内容验收',
    },
    {
      key: '/performance',
      icon: <BarChartOutlined />,
      label: '业绩追踪',
    },
    {
      key: '/commissions',
      icon: <MoneyCollectOutlined />,
      label: '佣金审批',
    },
    {
      key: '/influencers',
      icon: <TeamOutlined />,
      label: '达人管理',
    },
    {
      key: '/contracts',
      icon: <SettingOutlined />,
      label: '合同规则',
    },
    {
      key: '/notifications',
      icon: <BellOutlined />,
      label: '消息中心',
    },
  ];

  if (role === 'finance') {
    return allItems.filter(item => 
      ['/dashboard', '/commissions', '/performance', '/influencers', '/notifications'].includes(item.key)
    );
  }

  if (role === 'store') {
    return allItems.filter(item => 
      ['/dashboard', '/performance', '/commissions', '/influencers', '/notifications'].includes(item.key)
    );
  }

  if (role === 'marketing') {
    return allItems.filter(item => 
      ['/dashboard', '/contents', '/performance', '/commissions', '/influencers', '/notifications'].includes(item.key)
    );
  }

  if (role === 'supervisor') {
    return allItems.filter(item => 
      ['/dashboard', '/cooperations', '/contents', '/performance', '/commissions', '/influencers', '/contracts', '/notifications'].includes(item.key)
    );
  }

  return allItems;
};

const AppLayout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, clearUser } = useUserStore();
  const [collapsed, setCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user) {
      fetchUnreadCount();
    }
  }, [user]);

  const fetchUnreadCount = async () => {
    try {
      const res = await notificationApi.getUnreadCount(user!.id);
      setUnreadCount(res.count);
    } catch (e) {
      console.error(e);
    }
  };

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key);
  };

  const handleLogout = () => {
    clearUser();
    navigate('/login');
  };

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人中心',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  const selectedKey = '/' + location.pathname.split('/')[1];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="dark"
        width={220}
      >
        <div style={{ 
          height: 64, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          color: '#fff',
          fontSize: collapsed ? 14 : 18,
          fontWeight: 600,
          borderBottom: '1px solid rgba(255,255,255,0.1)',
        }}>
          {collapsed ? '医美' : '医美达人协作平台'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={getMenuItems(user?.role)}
          onClick={handleMenuClick}
        />
      </Sider>
      <Layout>
        <Header style={{ 
          background: '#fff', 
          padding: '0 24px', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          boxShadow: '0 1px 4px rgba(0,21,41,.08)',
        }}>
          <div style={{ fontSize: 16, fontWeight: 500 }}>
            企业微信应用 · 医美达人商务协作
          </div>
          <Space size={16}>
            <Badge count={unreadCount} size="small">
              <Button 
                type="text" 
                icon={<BellOutlined style={{ fontSize: 18 }} />} 
                onClick={() => navigate('/notifications')}
              />
            </Badge>
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <Avatar size="small" icon={<UserOutlined />} src={user?.avatar} />
                <span>{user?.name || '用户'}</span>
              </Space>
            </Dropdown>
          </Space>
        </Header>
        <Content style={{ margin: 0, background: '#f0f2f5', minHeight: 'auto' }}>
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default AppLayout;
