import React, { useState, useEffect, useCallback } from 'react';
import {
  Layout,
  Typography,
  Card,
  Table,
  Tag,
  Button,
  Space,
  Select,
  Modal,
  Form,
  Input,
  Checkbox,
  message,
} from 'antd';
import {
  ArrowLeftOutlined,
  EditOutlined,
  BookOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { Link } from 'react-router-dom';
import {
  getAdminUsers,
  updateAdminUser,
  syncUserEnrollments,
  getCourses,
} from '../../api/courses';

const { Header, Content } = Layout;
const { Title, Text } = Typography;
const { Option } = Select;

const ROLES = ['admin', 'business', 'inspector', 'educator', 'visitor'];

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([
    { id: 'commercial-cooking-operations', title: 'Inspecting Ventilation Systems for Commercial Cooking Operations' },
    { id: 'duct-cleaning', title: 'Duct Cleaning' },
  ]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingUser, setEditingUser] = useState(null);
  const [editForm] = Form.useForm();

  const [openCourseUser, setOpenCourseUser] = useState(null);
  const [selectedCourseIds, setSelectedCourseIds] = useState([]);

  const loadData = useCallback(() => {
    setLoading(true);
    Promise.all([
      getAdminUsers(),
      getCourses().catch(() => null),
    ])
      .then(([usersRes, coursesRes]) => {
        setUsers((usersRes && Array.isArray(usersRes.users)) ? usersRes.users : []);
        if (Array.isArray(coursesRes) && coursesRes.length > 0) {
          setCourses(coursesRes);
        }
      })
      .catch((err) => {
        message.error((err && err.message) || 'Failed to load users.');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRoleChange = async (user, newRole) => {
    setSaving(true);
    try {
      await updateAdminUser({
        user_id: user.id,
        name: user.name || '',
        email: user.email,
        role: newRole,
      });
      message.success(`Updated role for ${user.email} to ${newRole}.`);
      loadData();
    } catch (err) {
      message.error((err && err.message) || 'Failed to update role.');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    editForm.setFieldsValue({
      name: user.name || '',
      email: user.email,
      role: user.role,
    });
  };

  const handleEditSubmit = async (values) => {
    if (!editingUser) return;
    setSaving(true);
    try {
      await updateAdminUser({
        user_id: editingUser.id,
        name: values.name,
        email: values.email,
        role: values.role,
      });
      message.success('User updated.');
      setEditingUser(null);
      loadData();
    } catch (err) {
      message.error((err && err.message) || 'Failed to update user.');
    } finally {
      setSaving(false);
    }
  };

  const openCourseModal = (user) => {
    setOpenCourseUser(user);
    const enrolledIds = (user.enrollments || [])
      .filter((e) => e.status === 'enrolled')
      .map((e) => e.course_id);
    setSelectedCourseIds(enrolledIds);
  };

  const handleOpenCourseSubmit = async () => {
    if (!openCourseUser) return;
    setSaving(true);
    try {
      await syncUserEnrollments(openCourseUser.id, selectedCourseIds);
      message.success(`Enrollments updated for ${openCourseUser.email}.`);
      setOpenCourseUser(null);
      loadData();
    } catch (err) {
      message.error((err && err.message) || 'Failed to sync enrollments.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (val) => val || <Text type="secondary">(no name)</Text>,
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      width: 160,
      render: (role, record) => (
        <Select
          value={role}
          size="small"
          disabled={saving}
          onChange={(val) => handleRoleChange(record, val)}
          style={{ width: 130 }}
        >
          {ROLES.map((r) => (
            <Option key={r} value={r}>
              {r}
            </Option>
          ))}
        </Select>
      ),
    },
    {
      title: 'Enrollments',
      dataIndex: 'enrollments',
      key: 'enrollments',
      render: (enrollments) => {
        if (!enrollments || enrollments.length === 0) {
          return <Text type="secondary">None</Text>;
        }
        return (
          <Space size={[4, 4]} wrap>
            {enrollments.map((e) => (
              <Tag
                key={e.id}
                color={e.status === 'enrolled' ? 'green' : e.status === 'pending' ? 'orange' : 'default'}
              >
                {e.course_id}: {e.status}
              </Tag>
            ))}
          </Space>
        );
      },
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (val) => val || '—',
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 220,
      render: (_, record) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditModal(record)}>
            Edit
          </Button>
          <Button
            size="small"
            type="primary"
            icon={<BookOutlined />}
            onClick={() => openCourseModal(record)}
            style={{ background: '#1B4F72', borderColor: '#1B4F72' }}
          >
            Open course
          </Button>
        </Space>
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
            Admin User Management
          </Title>
        </Space>
        <Link to="/admin">
          <Button icon={<ArrowLeftOutlined />} ghost>
            Back to Admin
          </Button>
        </Link>
      </Header>

      <Content style={{ padding: 32, background: '#F4F6F9' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <Card style={{ borderRadius: 8 }}>
            <Title level={3} style={{ marginTop: 0, color: '#1B4F72' }}>
              All Users
            </Title>
            <Table
              rowKey="id"
              loading={loading}
              dataSource={users}
              columns={columns}
              pagination={{ pageSize: 15 }}
            />
          </Card>
        </div>
      </Content>

      {/* Edit User Modal */}
      <Modal
        title={editingUser ? `Edit User: ${editingUser.email}` : 'Edit User'}
        open={Boolean(editingUser)}
        onCancel={() => setEditingUser(null)}
        footer={null}
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" onFinish={handleEditSubmit}>
          <Form.Item name="name" label="Name">
            <Input placeholder="Full name" />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true, type: 'email', message: 'Valid email is required' }]}
          >
            <Input placeholder="user@example.com" />
          </Form.Item>
          {/* HIDE ROLE FORM ITEM IN ADMIN USERS PAGE */}
          <Form.Item name="role" label="Role" rules={[{ required: true }]} style={{ display: 'none' }}>
            <Select>
              {ROLES.map((r) => (
                <Option key={r} value={r}>
                  {r}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={saving}
              block
              style={{ background: '#1B4F72', borderColor: '#1B4F72' }}
            >
              Save Changes
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* Open Course Modal */}
      <Modal
        title={openCourseUser ? `Open Courses for ${openCourseUser.email}` : 'Open Courses'}
        open={Boolean(openCourseUser)}
        onCancel={() => setOpenCourseUser(null)}
        onOk={handleOpenCourseSubmit}
        confirmLoading={saving}
        okText="Save"
      >
        <Text style={{ display: 'block', marginBottom: 12 }}>
          Check courses to grant <strong>enrolled</strong> access. Unchecking removes enrolled access.
        </Text>
        <Checkbox.Group
          value={selectedCourseIds}
          onChange={setSelectedCourseIds}
          style={{ width: '100%' }}
        >
          <Space direction="vertical" style={{ width: '100%' }}>
            {courses.map((c) => {
              const isPending = (openCourseUser?.enrollments || []).some(
                (e) => e.course_id === c.id && e.status === 'pending'
              );
              return (
                <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Checkbox value={c.id}>{c.title}</Checkbox>
                  {isPending && <Tag color="orange">Pending</Tag>}
                </div>
              );
            })}
          </Space>
        </Checkbox.Group>
      </Modal>
    </Layout>
  );
}
