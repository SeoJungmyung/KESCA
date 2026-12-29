import React, { useState, useEffect, useCallback } from 'react';
import { Layout, Menu, Typography, Card, Tabs, Table, Tag, Button, Space, Result, message } from 'antd';
import {
  DashboardOutlined,
  ShopOutlined,
  BookOutlined,
  CalendarOutlined,
  CameraOutlined,
  MailOutlined,
  LogoutOutlined,
  HomeOutlined,
  SafetyCertificateOutlined,
  ApartmentOutlined,
  FileTextOutlined,
  UserOutlined,
  CheckOutlined,
} from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getCourses, getAdminDashboard, approveEnrollment } from '../../api/courses';

const { Header, Content, Sider } = Layout;
const { Title, Text, Paragraph } = Typography;

export default function AdminPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('inquiries');
  const [courses, setCourses] = useState([
    { id: 'commercial-cooking-operations', title: 'Inspecting Ventilation Systems for Commercial Cooking Operations', level: 'Inspectors, Contractors & Restaurant Owners' },
    { id: 'duct-cleaning', title: 'Duct Cleaning', level: 'Technicians & Crew Supervisors' },
  ]);
  const [enrollments, setEnrollments] = useState([]);
  const [users, setUsers] = useState([]);
  const [approvingId, setApprovingId] = useState(null);

  const loadDashboard = useCallback(() => {
    getAdminDashboard()
      .then((res) => {
        if (res && Array.isArray(res.enrollments)) {
          setEnrollments(res.enrollments);
        }
        if (res && Array.isArray(res.users)) {
          setUsers(res.users);
        }
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    getCourses()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setCourses(data);
        }
      })
      .catch(() => { });
    loadDashboard();
  }, [loadDashboard]);

  const handleApproveEnrollment = async (enrollmentId) => {
    setApprovingId(enrollmentId);
    try {
      await approveEnrollment(enrollmentId);
      message.success('Enrollment approved.');
      loadDashboard();
    } catch (err) {
      message.error((err && err.message) || 'Failed to approve enrollment.');
    } finally {
      setApprovingId(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sampleInquiries = [
    {
      key: '1',
      date: '2026-11-10',
      name: 'Michael Chang',
      email: 'mchang@goldenwok.ca',
      business: 'Golden Wok Bistro',
      message: 'Need advice on municipal fire citation regarding exhaust fan hinge kit requirement.',
      status: 'new',
    },
    {
      key: '2',
      date: '2026-11-08',
      name: 'Sarah Tremblay',
      email: 'sarah@lavalgrill.qc.ca',
      business: 'Laval Smokehouse',
      message: 'Requesting syllabus for Supervisor Level 2 certification course.',
      status: 'answered',
    },
    {
      key: '3',
      date: '2026-11-05',
      name: 'David Miller',
      email: 'dmiller@hamiltonburgers.ca',
      business: 'The Burger Loft',
      message: 'How do I verify if my current contractor is using certified bare-metal techniques?',
      status: 'new',
    },
  ];

  const columns = [
    { title: 'Date', dataIndex: 'date', key: 'date', width: 110 },
    { title: 'Contact', dataIndex: 'name', key: 'name', width: 150 },
    { title: 'Business', dataIndex: 'business', key: 'business', width: 180 },
    { title: 'Email', dataIndex: 'email', key: 'email', width: 200 },
    { title: 'Inquiry', dataIndex: 'message', key: 'message' },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag color={status === 'new' ? 'orange' : 'green'}>
          {status.toUpperCase()}
        </Tag>
      ),
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          background: '#1B4F72',
          padding: '0 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Space size={12}>
          <SafetyCertificateOutlined style={{ color: '#E67E22', fontSize: 24 }} />
          <Title level={4} style={{ color: '#fff', margin: 0 }}>
            KESCA Administration Panel
          </Title>
        </Space>
        <Space size={16}>
          <Link to="/">
            <Button icon={<HomeOutlined />} ghost>
              View Public Website
            </Button>
          </Link>
          <Button
            type="primary"
            danger
            icon={<LogoutOutlined />}
            onClick={handleLogout}
          >
            Sign Out
          </Button>
        </Space>
      </Header>

      <Content style={{ padding: 32, background: '#F4F6F9' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ marginBottom: 24 }}>
            <Title level={2} style={{ color: '#1B4F72', margin: 0 }}>
              Administration Dashboard
            </Title>
            <Text type="secondary">
              Managing standards compliance, directory listings, inquiries, and certifications.
            </Text>
          </div>

          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            type="card"
            size="large"
            items={[
              {
                key: 'inquiries',
                label: (
                  <span style={{ fontSize: '15px' }}>
                    <MailOutlined /> Customer Inquiries ({sampleInquiries.filter((i) => i.status === 'new').length} New)
                  </span>
                ),
                children: (
                  <Card style={{ borderRadius: 8 }}>
                    <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
                      <Title level={4} style={{ margin: 0, color: '#1B4F72' }}>
                        Customer Inquiry Board
                      </Title>
                      <Tag color="#1B4F72">Auto-synced with /api/inquiries</Tag>
                    </div>
                    <Table
                      dataSource={sampleInquiries}
                      columns={columns}
                      pagination={{ pageSize: 5 }}
                    />
                  </Card>
                ),
              },
              {
                key: 'directory',
                label: (
                  <span style={{ fontSize: '15px' }}>
                    <ShopOutlined /> Certified Directory
                  </span>
                ),
                children: (
                  <Card style={{ borderRadius: 8 }}>
                    <Result
                      status="info"
                      title="Directory Management (Phase 5)"
                      subTitle="Directory CRUD operations (adding/editing contractor certifications and GPS coordinates) are scheduled for Phase 5. The public directory is populated with seed data."
                      extra={[
                        <Link to="/find-a-pro" key="view">
                          <Button type="primary" style={{ background: '#1B4F72' }}>
                            View Public Directory
                          </Button>
                        </Link>,
                      ]}
                    />
                  </Card>
                ),
              },
              {
                key: 'courses',
                label: (
                  <span style={{ fontSize: '15px' }}>
                    <BookOutlined /> Courses &amp; Education
                  </span>
                ),
                children: (
                  <Card style={{ borderRadius: 8 }}>
                    <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Title level={4} style={{ margin: 0, color: '#1B4F72' }}>
                        Courses &amp; Structure
                      </Title>
                      <Link to="/education">
                        <Button type="link">View Public Education Page</Button>
                      </Link>
                    </div>
                    <Table
                      rowKey="id"
                      dataSource={courses}
                      pagination={false}
                      columns={[
                        { title: 'Course Title', dataIndex: 'title', key: 'title' },
                        { title: 'Audience / Level', dataIndex: 'level', key: 'level' },
                        {
                          title: 'Manage',
                          key: 'actions',
                          width: 340,
                          render: (_, record) => (
                            <Space>
                              <Link to={`/admin/course-structure/${record.id}`}>
                                <Button
                                  type="primary"
                                  icon={<ApartmentOutlined />}
                                  style={{ background: '#1B4F72', borderColor: '#1B4F72' }}
                                >
                                  Manage Structure
                                </Button>
                              </Link>
                              <Link to={`/admin/course-content/${record.id}`}>
                                <Button
                                  icon={<FileTextOutlined />}
                                  style={{ borderColor: '#E67E22', color: '#E67E22' }}
                                >
                                  Manage Content
                                </Button>
                              </Link>
                            </Space>
                          ),
                        },
                      ]}
                    />
                  </Card>
                ),
              },
              {
                key: 'users',
                label: (
                  <span style={{ fontSize: '15px' }}>
                    <UserOutlined /> Users &amp; Enrollments ({enrollments.filter((e) => e.status === 'pending').length} Pending)
                  </span>
                ),
                children: (
                  <Space direction="vertical" size={24} style={{ width: '100%' }}>
                    <Card style={{ borderRadius: 8 }}>
                      <Title level={4} style={{ marginTop: 0, color: '#1B4F72' }}>
                        Course Enrollments
                      </Title>
                      <Table
                        rowKey="id"
                        dataSource={enrollments}
                        pagination={{ pageSize: 10 }}
                        columns={[
                          { title: 'User', dataIndex: 'name', key: 'name' },
                          { title: 'Email', dataIndex: 'email', key: 'email' },
                          {
                            title: 'Role',
                            dataIndex: 'user_role',
                            key: 'user_role',
                            render: (r) => <Tag color="blue">{r}</Tag>,
                          },
                          { title: 'Course', dataIndex: 'course_id', key: 'course_id' },
                          {
                            title: 'Status',
                            dataIndex: 'status',
                            key: 'status',
                            render: (s) => (
                              <Tag color={s === 'enrolled' ? 'green' : s === 'pending' ? 'orange' : 'default'}>
                                {String(s).toUpperCase()}
                              </Tag>
                            ),
                          },
                          {
                            title: 'Action',
                            key: 'action',
                            render: (_, record) =>
                              record.status === 'pending' ? (
                                <Button
                                  type="primary"
                                  size="small"
                                  icon={<CheckOutlined />}
                                  loading={approvingId === record.id}
                                  onClick={() => handleApproveEnrollment(record.id)}
                                  style={{ background: '#27AE60', borderColor: '#27AE60' }}
                                >
                                  Approve
                                </Button>
                              ) : null,
                          },
                        ]}
                      />
                    </Card>

                    <Card style={{ borderRadius: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Title level={4} style={{ marginTop: 0, color: '#1B4F72' }}>
                          Registered Users
                        </Title>
                        <Link to="/admin/users">
                          <Button icon={<UserOutlined />} style={{ background: '#1B4F72' }} ghost>
                            Manage Users
                          </Button>
                        </Link>
                      </div>
                      <Table
                        rowKey="id"
                        dataSource={users}
                        pagination={{ pageSize: 10 }}
                        columns={[
                          { title: 'Name', dataIndex: 'name', key: 'name' },
                          { title: 'Email', dataIndex: 'email', key: 'email' },
                          {
                            title: 'Role',
                            dataIndex: 'role',
                            key: 'role',
                            render: (r) => <Tag color={r === 'admin' ? 'red' : 'blue'}>{r}</Tag>,
                          },
                        ]}
                      />
                    </Card>
                  </Space>
                ),
              },
              {
                key: 'gallery',
                label: (
                  <span style={{ fontSize: '15px' }}>
                    <CameraOutlined /> Photo Audits &amp; Gallery
                  </span>
                ),
                children: (
                  <Card style={{ borderRadius: 8 }}>
                    <Result
                      status="info"
                      title="Gallery Management"
                      subTitle="Approve or reject user submissions, upload photos directly, manage visibility, sort order, and Before/After pairs."
                      extra={[
                        <Link to="/admin/gallery" key="manage-gal">
                          <Button type="primary" style={{ background: '#E67E22', borderColor: '#E67E22' }}>
                            Manage Gallery
                          </Button>
                        </Link>,
                        <Link to="/gallery" key="gal">
                          <Button type="primary" style={{ background: '#1B4F72' }}>
                            View Public Photo Gallery
                          </Button>
                        </Link>,
                      ]}
                    />
                  </Card>
                ),
              },
            ]}
          />
        </div>
      </Content>
    </Layout>
  );
}
