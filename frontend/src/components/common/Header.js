import React, { useState, useMemo } from 'react';
import { Menu, Button, Drawer, Tag, Space } from 'antd';
import { MenuOutlined, LoginOutlined, LogoutOutlined, SettingOutlined, UserOutlined } from '@ant-design/icons';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import kescaLogo from '../../styles/images/logo_kesca.png';

const navItems = [
  { key: '/', label: 'Home' },
  { key: '/about', label: 'About' },
  { key: '/standards', label: 'Standards' },
  { key: '/find-a-pro', label: 'Find a Pro' },
  { key: '/certification', label: 'Certification' },
  { key: '/education', label: 'Education' },
  { key: '/events', label: 'Events' },
  { key: '/gallery', label: 'Gallery' },
  { key: '/contact', label: 'Contact' },
];

const headerStyle = {
  position: 'sticky',
  top: 0,
  zIndex: 1000,
  background: '#ffffff',
  borderBottom: '1px solid #E2E8F0',
  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
};

const innerStyle = {
  maxWidth: 1240,
  margin: '0 auto',
  padding: '0 20px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  height: 72,
  gap: 12,
};

export default function Header() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const selectedKey = useMemo(() => {
    const path = location.pathname;
    if (path === '/') return '/';
    const match = navItems.find((item) => item.key !== '/' && path.startsWith(item.key));
    return match ? match.key : '';
  }, [location.pathname]);

  const menuItems = useMemo(() => {
    return navItems.map((item) => ({
      key: item.key,
      label: (
        <Link
          to={item.key}
          onClick={() => setDrawerOpen(false)}
          style={{
            fontSize: 15,
            fontWeight: 600,
            color: selectedKey === item.key ? '#1B4F72' : '#2D3748',
          }}
        >
          {item.label}
        </Link>
      ),
    }));
  }, [selectedKey]);

  const handleLogout = async () => {
    await logout();
    setDrawerOpen(false);
    navigate('/');
  };

  return (
    <header style={headerStyle}>
      <div style={innerStyle}>
        {/* Logo Section */}
        <Link
          to="/"
          style={{
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexShrink: 0,
          }}
        >
          <img
            src={kescaLogo}
            alt="KESCA Logo"
            style={{
              height: 50,
              width: 50,
              objectFit: 'contain',
              borderRadius: 6,
            }}
          />
          <span
            style={{
              fontSize: 22,
              fontWeight: 900,
              color: '#1B4F72',
              letterSpacing: 1.5,
              lineHeight: 1.1,
            }}
          >
            KESCA
          </span>
        </Link>

        {/* Desktop Navigation Menu */}
        <nav
          className="desktop-nav"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            flex: '1 1 auto',
            minWidth: 0,
            gap: 8,
          }}
        >
          <Menu
            mode="horizontal"
            disabledOverflow={true}
            selectedKeys={selectedKey ? [selectedKey] : []}
            items={menuItems}
            style={{
              border: 'none',
              background: 'transparent',
              lineHeight: '70px',
              minWidth: 0,
              flex: '1 1 auto',
              justifyContent: 'flex-end',
            }}
          />

          {/* Auth Status */}
          <Space size={8} style={{ flexShrink: 0 }}>
            {user ? (
              <>
                <Tag color="#1B4F72" icon={<UserOutlined />} style={{ margin: 0 }}>
                  {user.name || user.email} ({user.role})
                </Tag>
                {user.role === 'admin' && (
                  <Link to="/admin">
                    <Button size="small" icon={<SettingOutlined />} style={{ borderColor: '#1B4F72', color: '#1B4F72' }}>
                      Admin
                    </Button>
                  </Link>
                )}
                <Button size="small" icon={<LogoutOutlined />} onClick={handleLogout}>
                  Logout
                </Button>
              </>
            ) : (
              <Link to="/login">
                <Button size="small" type="primary" icon={<LoginOutlined />} style={{ background: '#1B4F72', borderColor: '#1B4F72' }}>
                  Sign In
                </Button>
              </Link>
            )}
          </Space>
        </nav>

        {/* Mobile Hamburger Button */}
        <Button
          className="mobile-menu-btn"
          type="text"
          icon={<MenuOutlined style={{ fontSize: 24, color: '#1B4F72' }} />}
          onClick={() => setDrawerOpen(true)}
          style={{ display: 'none' }}
          aria-label="Toggle navigation menu"
        />
      </div>

      {/* Mobile Drawer Navigation */}
      <Drawer
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src={kescaLogo}
              alt="KESCA Logo"
              style={{ height: 36, width: 36, objectFit: 'contain' }}
            />
            <span style={{ color: '#1B4F72', fontWeight: 800, fontSize: 18 }}>KESCA</span>
          </div>
        }
        placement="right"
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        width={280}
      >
        <Menu
          mode="inline"
          selectedKeys={selectedKey ? [selectedKey] : []}
          items={menuItems}
          style={{ border: 'none', fontSize: 16 }}
        />
        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #eee' }}>
          {user ? (
            <Space direction="vertical" style={{ width: '100%' }}>
              <Tag color="#1B4F72" icon={<UserOutlined />}>
                {user.name || user.email} ({user.role})
              </Tag>
              {user.role === 'admin' && (
                <Link to="/admin" onClick={() => setDrawerOpen(false)}>
                  <Button block icon={<SettingOutlined />}>
                    Admin Dashboard
                  </Button>
                </Link>
              )}
              <Button block danger icon={<LogoutOutlined />} onClick={handleLogout}>
                Logout
              </Button>
            </Space>
          ) : (
            <Link to="/login" onClick={() => setDrawerOpen(false)}>
              <Button type="primary" block icon={<LoginOutlined />} style={{ background: '#1B4F72' }}>
                Sign In
              </Button>
            </Link>
          )}
        </div>
      </Drawer>

      <style>{`
        @media (max-width: 1120px) {
          .desktop-nav {
            display: none !important;
          }
          .mobile-menu-btn {
            display: inline-flex !important;
          }
        }
        .desktop-nav .ant-menu-horizontal {
          border-bottom: none !important;
          display: flex !important;
        }
        .desktop-nav .ant-menu-item {
          padding: 0 11px !important;
        }
        .desktop-nav .ant-menu-item-selected {
          color: #1B4F72 !important;
        }
      `}</style>
    </header>
  );
}
