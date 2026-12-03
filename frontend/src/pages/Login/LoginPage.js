import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, Alert, Tabs } from 'antd';
import { LockOutlined, MailOutlined, UserOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { register as apiRegister } from '../../api/auth';

const { Title, Text } = Typography;

export default function LoginPage() {
  const [loginForm] = Form.useForm();
  const [registerForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (values) => {
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const loggedInUser = await login(values.email, values.password);
      if (loggedInUser && loggedInUser.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/education');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (values) => {
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await apiRegister(values.name, values.email, values.password);
      setSuccessMessage('Account created! Please sign in with your email and password.');
      registerForm.resetFields();
    } catch (err) {
      setErrorMessage(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '60px 20px', background: '#F4F6F9', minHeight: '70vh' }}>
      <div style={{ maxWidth: 460, margin: '0 auto' }}>
        <Card style={{ borderRadius: 12, boxShadow: '0 6px 24px rgba(0,0,0,0.08)' }} bodyStyle={{ padding: 32 }}>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <SafetyCertificateOutlined style={{ fontSize: 44, color: '#E67E22', marginBottom: 10 }} />
            <Title level={2} style={{ color: '#1B4F72', margin: 0 }}>
              KESCA Member Sign In
            </Title>
            <Text type="secondary" style={{ fontSize: 14 }}>
              Sign in to access courses, certification applications, or administration
            </Text>
          </div>

          {errorMessage && (
            <Alert message={errorMessage} type="error" showIcon style={{ marginBottom: 16 }} />
          )}
          {successMessage && (
            <Alert message={successMessage} type="success" showIcon style={{ marginBottom: 16 }} />
          )}

          <Tabs
            defaultActiveKey="login"
            centered
            items={[
              {
                key: 'login',
                label: 'Sign In',
                children: (
                  <Form form={loginForm} layout="vertical" onFinish={handleLogin} size="large">
                    <Form.Item
                      name="email"
                      label="Email"
                      rules={[{ required: true, type: 'email', message: 'Please enter your email' }]}
                    >
                      <Input prefix={<MailOutlined style={{ color: '#aaa' }} />} placeholder="you@example.com" />
                    </Form.Item>
                    <Form.Item
                      name="password"
                      label="Password"
                      rules={[{ required: true, message: 'Please enter your password' }]}
                    >
                      <Input.Password prefix={<LockOutlined style={{ color: '#aaa' }} />} placeholder="••••••••" />
                    </Form.Item>
                    <Form.Item style={{ marginBottom: 0 }}>
                      <Button
                        type="primary"
                        htmlType="submit"
                        loading={loading}
                        block
                        style={{ background: '#1B4F72', borderColor: '#1B4F72', height: 46, fontWeight: 600 }}
                      >
                        Sign In
                      </Button>
                    </Form.Item>
                  </Form>
                ),
              },
              {
                key: 'register',
                label: 'Create Account',
                children: (
                  <Form form={registerForm} layout="vertical" onFinish={handleRegister} size="large">
                    <Form.Item
                      name="name"
                      label="Full Name"
                      rules={[{ required: true, message: 'Please enter your name' }]}
                    >
                      <Input prefix={<UserOutlined style={{ color: '#aaa' }} />} placeholder="Jane Smith" />
                    </Form.Item>
                    <Form.Item
                      name="email"
                      label="Email"
                      rules={[{ required: true, type: 'email', message: 'Please enter a valid email' }]}
                    >
                      <Input prefix={<MailOutlined style={{ color: '#aaa' }} />} placeholder="you@example.com" />
                    </Form.Item>
                    <Form.Item
                      name="password"
                      label="Password (min 8 characters)"
                      rules={[
                        { required: true, message: 'Please enter a password' },
                        { min: 8, message: 'Password must be at least 8 characters' },
                      ]}
                    >
                      <Input.Password prefix={<LockOutlined style={{ color: '#aaa' }} />} placeholder="••••••••" />
                    </Form.Item>
                    <Form.Item style={{ marginBottom: 0 }}>
                      <Button
                        type="primary"
                        htmlType="submit"
                        loading={loading}
                        block
                        style={{ background: '#E67E22', borderColor: '#E67E22', height: 46, fontWeight: 600 }}
                      >
                        Create Visitor Account
                      </Button>
                    </Form.Item>
                  </Form>
                ),
              },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

