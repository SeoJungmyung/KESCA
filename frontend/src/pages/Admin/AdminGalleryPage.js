import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Layout,
  Typography,
  Card,
  Table,
  Tag,
  Button,
  Space,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Switch,
  Upload,
  Radio,
  Empty,
  message,
} from 'antd';
import {
  ArrowLeftOutlined,
  PlusOutlined,
  UploadOutlined,
  CheckOutlined,
  CloseOutlined,
  EditOutlined,
  DeleteOutlined,
  ExclamationCircleOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { Link } from 'react-router-dom';
import {
  getAdminGallery,
  uploadGalleryImage,
  updateGalleryImage,
  deleteGalleryImage,
  getGalleryImageUrl,
} from '../../api/gallery';

const { Header, Content } = Layout;
const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const STATUS_META = {
  pending: { color: 'orange', label: 'Pending' },
  approved: { color: 'green', label: 'Approved' },
  rejected: { color: 'red', label: 'Rejected' },
};

const TYPE_META = {
  general: { color: 'blue', label: 'General' },
  before: { color: 'volcano', label: 'Before' },
  after: { color: 'green', label: 'After' },
};

function generatePairId() {
  return `pair-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function AdminGalleryPage() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const [editItem, setEditItem] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editForm] = Form.useForm();

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadType, setUploadType] = useState('general');
  const [pairMode, setPairMode] = useState('new');
  const [uploadForm] = Form.useForm();

  const loadImages = useCallback(() => {
    setLoading(true);
    getAdminGallery()
      .then((res) => {
        setImages(res && Array.isArray(res.images) ? res.images : []);
      })
      .catch((err) => {
        message.error((err && err.message) || 'Failed to load gallery images.');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadImages();
  }, [loadImages]);

  const pendingImages = useMemo(
    () => images.filter((img) => img.status === 'pending'),
    [images]
  );

  const existingPairs = useMemo(() => {
    const seen = new Map();
    for (const img of images) {
      if (img.pair_id && !seen.has(img.pair_id)) {
        seen.set(img.pair_id, `${img.pair_id} (${img.title})`);
      }
    }
    return Array.from(seen.entries()).map(([id, label]) => ({ id, label }));
  }, [images]);

  const handleQuickUpdate = async (id, patch, successMsg) => {
    setBusyId(id);
    try {
      await updateGalleryImage({ id, ...patch });
      if (successMsg) message.success(successMsg);
      loadImages();
    } catch (err) {
      message.error((err && err.message) || 'Failed to update image.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (item) => {
    Modal.confirm({
      title: 'Delete gallery image?',
      icon: <ExclamationCircleOutlined />,
      content: `This will permanently delete "${item.title}" and its uploaded file.`,
      okText: 'Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        setBusyId(item.id);
        try {
          await deleteGalleryImage(item.id);
          message.success('Image deleted.');
          loadImages();
        } catch (err) {
          message.error((err && err.message) || 'Failed to delete image.');
        } finally {
          setBusyId(null);
        }
      },
    });
  };

  const openEditModal = (item) => {
    setEditItem(item);
    editForm.setFieldsValue({
      title: item.title,
      description: item.description || '',
      image_type: item.image_type,
      pair_id: item.pair_id || '',
      status: item.status,
      sort_order: item.sort_order,
      is_visible: Boolean(item.is_visible),
    });
  };

  const handleEditSubmit = async (values) => {
    if (!editItem) return;
    setEditSaving(true);
    try {
      await updateGalleryImage({
        id: editItem.id,
        title: values.title.trim(),
        description: values.description ? values.description.trim() : null,
        image_type: values.image_type,
        pair_id: values.pair_id ? values.pair_id.trim() : null,
        status: values.status,
        sort_order: Number(values.sort_order) || 0,
        is_visible: values.is_visible ? 1 : 0,
      });
      message.success('Image updated.');
      setEditItem(null);
      loadImages();
    } catch (err) {
      message.error((err && err.message) || 'Failed to save changes.');
    } finally {
      setEditSaving(false);
    }
  };

  const openUploadModal = () => {
    uploadForm.resetFields();
    setSelectedFile(null);
    setUploadType('general');
    setPairMode(existingPairs.length > 0 ? 'existing' : 'new');
    uploadForm.setFieldsValue({ image_type: 'general' });
    setUploadOpen(true);
  };

  const handleBeforeUpload = (file) => {
    const lowerName = (file.name || '').toLowerCase();
    const validExt =
      lowerName.endsWith('.jpg') ||
      lowerName.endsWith('.jpeg') ||
      lowerName.endsWith('.png') ||
      lowerName.endsWith('.webp');
    if (!validExt) {
      message.error('Only JPG, PNG, and WEBP image files are allowed.');
      return Upload.LIST_IGNORE;
    }
    if (file.size > MAX_FILE_SIZE) {
      message.error('Image size must be 10MB or smaller.');
      return Upload.LIST_IGNORE;
    }
    setSelectedFile(file);
    return false;
  };

  const handleUploadSubmit = async (values) => {
    if (!selectedFile) {
      message.error('Please select an image file.');
      return;
    }

    const formData = new FormData();
    formData.append('image', selectedFile);
    formData.append('title', values.title.trim());
    if (values.description && values.description.trim()) {
      formData.append('description', values.description.trim());
    }
    formData.append('image_type', values.image_type);

    if (values.image_type === 'before' || values.image_type === 'after') {
      const pairId =
        pairMode === 'existing' && values.existing_pair_id
          ? values.existing_pair_id
          : values.new_pair_id && values.new_pair_id.trim()
          ? values.new_pair_id.trim()
          : generatePairId();
      formData.append('pair_id', pairId);
    }

    setUploading(true);
    try {
      await uploadGalleryImage(formData);
      message.success('Photo uploaded and published immediately.');
      setUploadOpen(false);
      setSelectedFile(null);
      uploadForm.resetFields();
      loadImages();
    } catch (err) {
      message.error((err && err.message) || 'Failed to upload photo.');
    } finally {
      setUploading(false);
    }
  };

  const renderThumbnail = (path, title) => (
    <img
      src={getGalleryImageUrl(path)}
      alt={title}
      style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 4, display: 'block' }}
    />
  );

  const pendingColumns = [
    {
      title: 'Thumbnail',
      dataIndex: 'image_path',
      key: 'image_path',
      width: 90,
      render: (path, record) => renderThumbnail(path, record.title),
    },
    { title: 'Title', dataIndex: 'title', key: 'title' },
    {
      title: 'Type',
      dataIndex: 'image_type',
      key: 'image_type',
      width: 100,
      render: (t) => {
        const meta = TYPE_META[t] || TYPE_META.general;
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Pair ID',
      dataIndex: 'pair_id',
      key: 'pair_id',
      width: 150,
      render: (val) => val || <Text type="secondary">—</Text>,
    },
    {
      title: 'Uploaded By',
      dataIndex: 'user_name',
      key: 'user_name',
      width: 140,
      render: (val) => val || '—',
    },
    { title: 'Submitted', dataIndex: 'created_at', key: 'created_at', width: 170 },
    {
      title: 'Actions',
      key: 'actions',
      width: 210,
      render: (_, record) => (
        <Space>
          <Button
            type="primary"
            size="small"
            icon={<CheckOutlined />}
            loading={busyId === record.id}
            style={{ background: '#27AE60', borderColor: '#27AE60' }}
            onClick={() => handleQuickUpdate(record.id, { status: 'approved' }, 'Image approved and published.')}
          >
            Approve
          </Button>
          <Button
            danger
            size="small"
            icon={<CloseOutlined />}
            loading={busyId === record.id}
            onClick={() => handleQuickUpdate(record.id, { status: 'rejected' }, 'Image rejected.')}
          >
            Reject
          </Button>
        </Space>
      ),
    },
  ];

  const allColumns = [
    {
      title: 'Thumbnail',
      dataIndex: 'image_path',
      key: 'image_path',
      width: 90,
      render: (path, record) => renderThumbnail(path, record.title),
    },
    { title: 'Title', dataIndex: 'title', key: 'title' },
    {
      title: 'Type',
      dataIndex: 'image_type',
      key: 'image_type',
      width: 95,
      render: (t) => {
        const meta = TYPE_META[t] || TYPE_META.general;
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Pair ID',
      dataIndex: 'pair_id',
      key: 'pair_id',
      width: 140,
      render: (val) => val || <Text type="secondary">—</Text>,
    },
    {
      title: 'Uploaded By',
      dataIndex: 'user_name',
      key: 'user_name',
      width: 130,
      render: (val) => val || '—',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 105,
      render: (s) => {
        const meta = STATUS_META[s] || STATUS_META.pending;
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Order',
      dataIndex: 'sort_order',
      key: 'sort_order',
      width: 100,
      render: (val, record) => (
        <InputNumber
          size="small"
          min={0}
          defaultValue={val}
          style={{ width: 72 }}
          onBlur={(e) => {
            const nextVal = parseInt(e.target.value, 10);
            if (!Number.isNaN(nextVal) && nextVal !== val) {
              handleQuickUpdate(record.id, { sort_order: nextVal }, 'Sort order updated.');
            }
          }}
          onPressEnter={(e) => {
            const nextVal = parseInt(e.target.value, 10);
            if (!Number.isNaN(nextVal) && nextVal !== val) {
              handleQuickUpdate(record.id, { sort_order: nextVal }, 'Sort order updated.');
            }
          }}
        />
      ),
    },
    {
      title: 'Visible',
      dataIndex: 'is_visible',
      key: 'is_visible',
      width: 90,
      render: (val, record) => (
        <Switch
          size="small"
          checked={Boolean(val)}
          loading={busyId === record.id}
          onChange={(checked) =>
            handleQuickUpdate(
              record.id,
              { is_visible: checked ? 1 : 0 },
              checked ? 'Image set to visible.' : 'Image hidden.'
            )
          }
        />
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 170,
      render: (_, record) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditModal(record)}>
            Edit
          </Button>
          <Button
            size="small"
            danger
            icon={<DeleteOutlined />}
            loading={busyId === record.id}
            onClick={() => handleDelete(record)}
          >
            Delete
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
            Admin Gallery Management
          </Title>
        </Space>
        <Space size={12}>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={openUploadModal}
            style={{ background: '#E67E22', borderColor: '#E67E22' }}
          >
            Upload Photo
          </Button>
          <Link to="/admin">
            <Button icon={<ArrowLeftOutlined />} ghost>
              Back to Admin
            </Button>
          </Link>
        </Space>
      </Header>

      <Content style={{ padding: 32, background: '#F4F6F9' }}>
        <div style={{ maxWidth: 1320, margin: '0 auto' }}>
          <Space direction="vertical" size={24} style={{ width: '100%' }}>
            {/* Pending Approval Section */}
            <Card
              style={{ borderRadius: 8 }}
              title={
                <Space>
                  <span style={{ color: '#1B4F72', fontWeight: 700 }}>Pending Approval</span>
                  <Tag color={pendingImages.length > 0 ? 'orange' : 'default'}>
                    {pendingImages.length}
                  </Tag>
                </Space>
              }
            >
              {pendingImages.length === 0 && !loading ? (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="No photos waiting for approval."
                />
              ) : (
                <Table
                  rowKey="id"
                  loading={loading}
                  dataSource={pendingImages}
                  columns={pendingColumns}
                  pagination={{ pageSize: 10 }}
                  scroll={{ x: 900 }}
                />
              )}
            </Card>

            {/* All Gallery Images Section */}
            <Card
              style={{ borderRadius: 8 }}
              title={
                <Space>
                  <span style={{ color: '#1B4F72', fontWeight: 700 }}>All Gallery Photos</span>
                  <Tag color="#1B4F72">{images.length}</Tag>
                </Space>
              }
            >
              <Table
                rowKey="id"
                loading={loading}
                dataSource={images}
                columns={allColumns}
                pagination={{ pageSize: 15 }}
                scroll={{ x: 1050 }}
              />
            </Card>
          </Space>
        </div>
      </Content>

      {/* Edit Image Modal */}
      <Modal
        title={editItem ? `Edit Photo: ${editItem.title}` : 'Edit Photo'}
        open={Boolean(editItem)}
        onCancel={() => setEditItem(null)}
        footer={null}
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" onFinish={handleEditSubmit}>
          <Form.Item
            name="title"
            label="Title"
            rules={[{ required: true, message: 'Title is required.' }]}
          >
            <Input maxLength={255} />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <TextArea rows={3} />
          </Form.Item>
          <Form.Item name="image_type" label="Photo Type" rules={[{ required: true }]}>
            <Select>
              <Option value="general">General</Option>
              <Option value="before">Before</Option>
              <Option value="after">After</Option>
            </Select>
          </Form.Item>
          <Form.Item name="pair_id" label="Pair ID (optional)">
            <Input placeholder="e.g. toronto-kitchen-01" maxLength={64} />
          </Form.Item>
          <Form.Item name="status" label="Status" rules={[{ required: true }]}>
            <Select>
              <Option value="pending">Pending</Option>
              <Option value="approved">Approved</Option>
              <Option value="rejected">Rejected</Option>
            </Select>
          </Form.Item>
          <Space size={24}>
            <Form.Item name="sort_order" label="Sort Order">
              <InputNumber min={0} />
            </Form.Item>
            <Form.Item name="is_visible" label="Visible" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Space>
          <Form.Item style={{ marginBottom: 0 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setEditItem(null)}>Cancel</Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={editSaving}
                style={{ background: '#1B4F72', borderColor: '#1B4F72' }}
              >
                Save Changes
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Admin Direct Upload Modal */}
      <Modal
        title="Upload Gallery Photo (Published Immediately)"
        open={uploadOpen}
        onCancel={() => setUploadOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={uploadForm}
          layout="vertical"
          onFinish={handleUploadSubmit}
          initialValues={{ image_type: 'general' }}
        >
          <Form.Item label="Image File (JPG, PNG, WEBP — max 10MB)" required>
            <Upload
              beforeUpload={handleBeforeUpload}
              onRemove={() => setSelectedFile(null)}
              fileList={selectedFile ? [selectedFile] : []}
              maxCount={1}
              accept=".jpg,.jpeg,.png,.webp"
              listType="picture"
            >
              <Button icon={<UploadOutlined />}>Select Image</Button>
            </Upload>
          </Form.Item>

          <Form.Item
            name="title"
            label="Title"
            rules={[{ required: true, message: 'Please enter a title.' }]}
          >
            <Input placeholder="Photo title" maxLength={255} />
          </Form.Item>

          <Form.Item name="description" label="Description (optional)">
            <TextArea rows={3} placeholder="Add brief notes..." />
          </Form.Item>

          <Form.Item name="image_type" label="Photo Type" rules={[{ required: true }]}>
            <Select onChange={(val) => setUploadType(val)}>
              <Option value="general">General</Option>
              <Option value="before">Before</Option>
              <Option value="after">After</Option>
            </Select>
          </Form.Item>

          {(uploadType === 'before' || uploadType === 'after') && (
            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 8,
                padding: 16,
                marginBottom: 20,
              }}
            >
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                Before / After Pair
              </Text>
              <Radio.Group
                value={pairMode}
                onChange={(e) => setPairMode(e.target.value)}
                style={{ marginBottom: 12 }}
              >
                <Radio value="new">Create new pair</Radio>
                <Radio value="existing" disabled={existingPairs.length === 0}>
                  Link to existing pair
                </Radio>
              </Radio.Group>

              {pairMode === 'existing' ? (
                <Form.Item
                  name="existing_pair_id"
                  label="Existing Pair"
                  rules={[{ required: true, message: 'Please choose a pair.' }]}
                  style={{ marginBottom: 0 }}
                >
                  <Select placeholder="Select an existing pair">
                    {existingPairs.map((p) => (
                      <Option key={p.id} value={p.id}>
                        {p.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              ) : (
                <Form.Item
                  name="new_pair_id"
                  label="New Pair ID (optional — auto-generated if left blank)"
                  style={{ marginBottom: 0 }}
                >
                  <Input placeholder="e.g. toronto-kitchen-01" maxLength={64} />
                </Form.Item>
              )}
            </div>
          )}

          <Form.Item style={{ marginBottom: 0 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setUploadOpen(false)}>Cancel</Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={uploading}
                style={{ background: '#E67E22', borderColor: '#E67E22' }}
              >
                Upload &amp; Publish
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
}
