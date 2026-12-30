import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Row,
  Col,
  Typography,
  Card,
  Tag,
  Space,
  Button,
  Modal,
  Form,
  Input,
  Select,
  Upload,
  Radio,
  Spin,
  Empty,
  Alert,
  List,
  Popconfirm,
  Divider,
  message,
} from 'antd';
import {
  UploadOutlined,
  PlusOutlined,
  DeleteOutlined,
  UserOutlined,
  PictureOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import {
  getGallery,
  getMyGallery,
  uploadGalleryImage,
  deleteGalleryImage,
  getGalleryImageUrl,
} from '../../api/gallery';
import { useAuth } from '../../context/AuthContext';
import SectionTitle from '../../components/common/SectionTitle';

const { Title, Paragraph, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const UPLOAD_ALLOWED_ROLES = ['educator', 'business', 'inspector', 'admin'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const STATUS_META = {
  pending: { color: 'orange', label: 'Pending Approval' },
  approved: { color: 'green', label: 'Published' },
  rejected: { color: 'red', label: 'Rejected' },
};

const TYPE_META = {
  general: { color: 'blue', label: 'General' },
  before: { color: 'volcano', label: 'Before' },
  after: { color: 'green', label: 'After' },
};

function groupGalleryItems(images) {
  const pairMap = {};
  const result = [];

  for (const img of images || []) {
    if (
      img.pair_id &&
      (img.image_type === 'before' || img.image_type === 'after')
    ) {
      if (!pairMap[img.pair_id]) {
        pairMap[img.pair_id] = {
          key: `pair-${img.pair_id}`,
          kind: 'pair',
          pair_id: img.pair_id,
          before: null,
          after: null,
          title: img.title,
          description: img.description,
          user_name: img.user_name,
        };
        result.push(pairMap[img.pair_id]);
      }
      if (img.image_type === 'before' && !pairMap[img.pair_id].before) {
        pairMap[img.pair_id].before = img;
      } else if (img.image_type === 'after' && !pairMap[img.pair_id].after) {
        pairMap[img.pair_id].after = img;
      } else {
        result.push({ key: `single-${img.id}`, kind: 'single', item: img });
      }
    } else {
      result.push({ key: `single-${img.id}`, kind: 'single', item: img });
    }
  }

  return result.map((entry) => {
    if (entry.kind !== 'pair') return entry;
    if (entry.before && entry.after) {
      return {
        ...entry,
        title: entry.after.title || entry.before.title,
        description: entry.after.description || entry.before.description,
        user_name: entry.after.user_name || entry.before.user_name,
      };
    }
    const only = entry.before || entry.after;
    return { key: `single-${only.id}`, kind: 'single', item: only };
  });
}

function generatePairId() {
  return `pair-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function GalleryPage() {
  const { user } = useAuth();
  const canUpload = Boolean(user && UPLOAD_ALLOWED_ROLES.includes(user.role));

  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [myImages, setMyImages] = useState([]);
  const [loadingMine, setLoadingMine] = useState(false);

  const [activeEntry, setActiveEntry] = useState(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [imageType, setImageType] = useState('general');
  const [pairMode, setPairMode] = useState('new');
  const [form] = Form.useForm();

  const loadGallery = useCallback(() => {
    setLoading(true);
    setLoadError('');
    getGallery()
      .then((res) => {
        const list = res && Array.isArray(res.images) ? res.images : [];
        setImages(list);
      })
      .catch((err) => {
        setLoadError((err && err.message) || 'Failed to load gallery images.');
      })
      .finally(() => setLoading(false));
  }, []);

  const loadMyGallery = useCallback(() => {
    if (!canUpload) {
      setMyImages([]);
      return;
    }
    setLoadingMine(true);
    getMyGallery()
      .then((res) => {
        const list = res && Array.isArray(res.images) ? res.images : [];
        setMyImages(list);
      })
      .catch(() => {
        setMyImages([]);
      })
      .finally(() => setLoadingMine(false));
  }, [canUpload]);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  useEffect(() => {
    loadMyGallery();
  }, [loadMyGallery]);

  const galleryEntries = useMemo(() => groupGalleryItems(images), [images]);

  const existingPairs = useMemo(() => {
    const seen = new Map();
    for (const img of myImages) {
      if (img.pair_id && !seen.has(img.pair_id)) {
        seen.set(img.pair_id, `${img.pair_id} (${img.title})`);
      }
    }
    return Array.from(seen.entries()).map(([id, label]) => ({ id, label }));
  }, [myImages]);

  const handleOpenUpload = () => {
    form.resetFields();
    setSelectedFile(null);
    setImageType('general');
    setPairMode(existingPairs.length > 0 ? 'existing' : 'new');
    form.setFieldsValue({ image_type: 'general' });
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
      message.error('Please select an image file to upload.');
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
      let pairId = '';
      if (pairMode === 'existing' && values.existing_pair_id) {
        pairId = values.existing_pair_id;
      } else {
        pairId =
          values.new_pair_id && values.new_pair_id.trim()
            ? values.new_pair_id.trim()
            : generatePairId();
      }
      formData.append('pair_id', pairId);
    }

    setSubmitting(true);
    try {
      const res = await uploadGalleryImage(formData);
      const createdStatus = res && res.image ? res.image.status : 'pending';
      if (createdStatus === 'approved') {
        message.success('Photo uploaded and published.');
      } else {
        message.success('Photo uploaded! It is now pending admin approval.');
      }
      setUploadOpen(false);
      setSelectedFile(null);
      form.resetFields();
      loadGallery();
      loadMyGallery();
    } catch (err) {
      message.error((err && err.message) || 'Failed to upload photo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMine = async (id) => {
    try {
      await deleteGalleryImage(id);
      message.success('Photo deleted.');
      loadGallery();
      loadMyGallery();
    } catch (err) {
      message.error((err && err.message) || 'Failed to delete photo.');
    }
  };

  return (
    <div style={{ paddingBottom: 60 }}>
      {/* Banner */}
      <div
        style={{
          background: '#1B4F72',
          color: '#fff',
          padding: '60px 20px',
          textAlign: 'center',
        }}
      >
        <div className="container">
          <Tag color="#E67E22" style={{ marginBottom: 12, fontSize: 14, padding: '2px 10px' }}>
            KESCA Photo Gallery
          </Tag>
          <Title level={1} style={{ color: '#fff', marginBottom: 16 }}>
            Before &amp; After Gallery
          </Title>
          <Paragraph
            style={{
              color: 'rgba(255,255,255,0.85)',
              fontSize: 18,
              maxWidth: 760,
              margin: '0 auto 24px',
            }}
          >
            Real field photos submitted by KESCA licensed contractors, educators, and inspectors
            showing commercial kitchen exhaust and ventilation work.
          </Paragraph>
          {canUpload && (
            <Button
              type="primary"
              size="large"
              icon={<PlusOutlined />}
              onClick={handleOpenUpload}
              style={{
                background: '#E67E22',
                borderColor: '#E67E22',
                fontWeight: 600,
                height: 46,
                padding: '0 28px',
              }}
            >
              Upload Photo
            </Button>
          )}
        </div>
      </div>

      {/* Main Public Gallery Grid */}
      <section className="section">
        <div className="container">
          <SectionTitle
            title="Published Photos"
            subtitle="Click any card to view full-size photos. Matching Before & After photos are displayed side by side."
          />

          {loadError && (
            <Alert
              type="error"
              showIcon
              message="Could not load gallery"
              description={loadError}
              style={{ marginBottom: 24 }}
            />
          )}

          {loading ? (
            <div style={{ textAlign: 'center', padding: '64px 0' }}>
              <Spin size="large" tip="Loading gallery..." />
            </div>
          ) : galleryEntries.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="No published gallery photos yet."
              style={{ padding: '48px 0' }}
            />
          ) : (
            <Row gutter={[24, 24]}>
              {galleryEntries.map((entry) => {
                if (entry.kind === 'pair') {
                  return (
                    <Col xs={24} md={12} lg={12} key={entry.key}>
                      <Card
                        hoverable
                        onClick={() => setActiveEntry(entry)}
                        style={{ borderRadius: 12, overflow: 'hidden', height: '100%' }}
                        bodyStyle={{ padding: 20 }}
                      >
                        <Row gutter={[8, 8]} style={{ marginBottom: 14 }}>
                          <Col span={12}>
                            <div style={{ position: 'relative' }}>
                              <img
                                src={getGalleryImageUrl(entry.before.image_path)}
                                alt={`${entry.title} - Before`}
                                style={{
                                  width: '100%',
                                  height: 210,
                                  objectFit: 'cover',
                                  borderRadius: 6,
                                  display: 'block',
                                }}
                              />
                              <Tag
                                color="volcano"
                                style={{
                                  position: 'absolute',
                                  top: 8,
                                  left: 8,
                                  fontWeight: 700,
                                  margin: 0,
                                }}
                              >
                                BEFORE
                              </Tag>
                            </div>
                          </Col>
                          <Col span={12}>
                            <div style={{ position: 'relative' }}>
                              <img
                                src={getGalleryImageUrl(entry.after.image_path)}
                                alt={`${entry.title} - After`}
                                style={{
                                  width: '100%',
                                  height: 210,
                                  objectFit: 'cover',
                                  borderRadius: 6,
                                  display: 'block',
                                }}
                              />
                              <Tag
                                color="green"
                                style={{
                                  position: 'absolute',
                                  top: 8,
                                  left: 8,
                                  fontWeight: 700,
                                  margin: 0,
                                }}
                              >
                                AFTER
                              </Tag>
                            </div>
                          </Col>
                        </Row>

                        <Space style={{ marginBottom: 6 }} wrap>
                          <Tag color="#1B4F72" icon={<SwapOutlined />}>
                            Before / After Pair
                          </Tag>
                        </Space>
                        <Title level={4} style={{ color: '#1B4F72', margin: '4px 0 8px' }}>
                          {entry.title}
                        </Title>
                        {entry.description && (
                          <Paragraph
                            ellipsis={{ rows: 2 }}
                            style={{ color: '#555', fontSize: 14, marginBottom: 12 }}
                          >
                            {entry.description}
                          </Paragraph>
                        )}
                        <Space size={6} style={{ color: '#718096', fontSize: 13 }}>
                          <UserOutlined />
                          <span>{entry.user_name || 'KESCA Member'}</span>
                        </Space>
                      </Card>
                    </Col>
                  );
                }

                const item = entry.item;
                const typeMeta = TYPE_META[item.image_type] || TYPE_META.general;
                return (
                  <Col xs={24} sm={12} lg={8} key={entry.key}>
                    <Card
                      hoverable
                      onClick={() => setActiveEntry(entry)}
                      style={{ borderRadius: 12, overflow: 'hidden', height: '100%' }}
                      cover={
                        <div style={{ position: 'relative' }}>
                          <img
                            src={getGalleryImageUrl(item.image_path)}
                            alt={item.title}
                            style={{
                              width: '100%',
                              height: 210,
                              objectFit: 'cover',
                              display: 'block',
                            }}
                          />
                          <Tag
                            color={typeMeta.color}
                            style={{
                              position: 'absolute',
                              top: 10,
                              left: 10,
                              fontWeight: 700,
                              margin: 0,
                            }}
                          >
                            {typeMeta.label.toUpperCase()}
                          </Tag>
                        </div>
                      }
                      bodyStyle={{ padding: 20 }}
                    >
                      <Title level={4} style={{ color: '#1B4F72', margin: '0 0 8px' }}>
                        {item.title}
                      </Title>
                      {item.description && (
                        <Paragraph
                          ellipsis={{ rows: 2 }}
                          style={{ color: '#555', fontSize: 14, marginBottom: 12 }}
                        >
                          {item.description}
                        </Paragraph>
                      )}
                      <Space size={6} style={{ color: '#718096', fontSize: 13 }}>
                        <UserOutlined />
                        <span>{item.user_name || 'KESCA Member'}</span>
                      </Space>
                    </Card>
                  </Col>
                );
              })}
            </Row>
          )}
        </div>
      </section>

      {/* My Submissions (only for logged-in eligible roles) */}
      {canUpload && (
        <section className="section section-alt">
          <div className="container">
            <Card
              style={{ borderRadius: 12 }}
              title={
                <Space>
                  <PictureOutlined style={{ color: '#1B4F72' }} />
                  <span style={{ color: '#1B4F72', fontWeight: 700 }}>My Submissions</span>
                </Space>
              }
              extra={
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={handleOpenUpload}
                  style={{ background: '#E67E22', borderColor: '#E67E22' }}
                >
                  Upload Photo
                </Button>
              }
            >
              {loadingMine ? (
                <div style={{ textAlign: 'center', padding: 32 }}>
                  <Spin />
                </div>
              ) : myImages.length === 0 ? (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="You have not uploaded any photos yet."
                />
              ) : (
                <List
                  itemLayout="horizontal"
                  dataSource={myImages}
                  renderItem={(item) => {
                    const statusMeta = STATUS_META[item.status] || STATUS_META.pending;
                    const typeMeta = TYPE_META[item.image_type] || TYPE_META.general;
                    return (
                      <List.Item
                        actions={[
                          <Popconfirm
                            key="del"
                            title="Delete this photo?"
                            onConfirm={() => handleDeleteMine(item.id)}
                            okText="Delete"
                            cancelText="Cancel"
                            okButtonProps={{ danger: true }}
                          >
                            <Button type="text" danger icon={<DeleteOutlined />}>
                              Delete
                            </Button>
                          </Popconfirm>,
                        ]}
                      >
                        <List.Item.Meta
                          avatar={
                            <img
                              src={getGalleryImageUrl(item.image_path)}
                              alt={item.title}
                              style={{
                                width: 72,
                                height: 54,
                                objectFit: 'cover',
                                borderRadius: 6,
                              }}
                            />
                          }
                          title={
                            <Space wrap>
                              <Text strong style={{ color: '#1B4F72' }}>
                                {item.title}
                              </Text>
                              <Tag color={typeMeta.color}>{typeMeta.label}</Tag>
                              <Tag color={statusMeta.color}>{statusMeta.label}</Tag>
                              {item.pair_id && <Tag color="default">Pair: {item.pair_id}</Tag>}
                            </Space>
                          }
                          description={item.description || 'No description provided.'}
                        />
                      </List.Item>
                    );
                  }}
                />
              )}
            </Card>
          </div>
        </section>
      )}

      {/* Large View Modal */}
      <Modal
        open={Boolean(activeEntry)}
        onCancel={() => setActiveEntry(null)}
        footer={null}
        width={activeEntry && activeEntry.kind === 'pair' ? 960 : 720}
        title={activeEntry ? activeEntry.kind === 'pair' ? activeEntry.title : activeEntry.item.title : ''}
      >
        {activeEntry && activeEntry.kind === 'pair' ? (
          <div>
            <Row gutter={[16, 16]}>
              <Col xs={24} md={12}>
                <Tag color="volcano" style={{ marginBottom: 8, fontWeight: 700 }}>
                  BEFORE
                </Tag>
                <img
                  src={getGalleryImageUrl(activeEntry.before.image_path)}
                  alt={`${activeEntry.title} - Before`}
                  style={{ width: '100%', maxHeight: 520, objectFit: 'contain', borderRadius: 8, background: '#f5f5f5' }}
                />
              </Col>
              <Col xs={24} md={12}>
                <Tag color="green" style={{ marginBottom: 8, fontWeight: 700 }}>
                  AFTER
                </Tag>
                <img
                  src={getGalleryImageUrl(activeEntry.after.image_path)}
                  alt={`${activeEntry.title} - After`}
                  style={{ width: '100%', maxHeight: 520, objectFit: 'contain', borderRadius: 8, background: '#f5f5f5' }}
                />
              </Col>
            </Row>
            <Divider style={{ margin: '16px 0' }} />
            {activeEntry.description && (
              <Paragraph style={{ fontSize: 15, color: '#444' }}>
                {activeEntry.description}
              </Paragraph>
            )}
            <Space size={8} style={{ color: '#718096' }}>
              <UserOutlined />
              <span>Uploaded by {activeEntry.user_name || 'KESCA Member'}</span>
            </Space>
          </div>
        ) : activeEntry && activeEntry.kind === 'single' ? (
          <div>
            <Tag
              color={(TYPE_META[activeEntry.item.image_type] || TYPE_META.general).color}
              style={{ marginBottom: 8, fontWeight: 700 }}
            >
              {(TYPE_META[activeEntry.item.image_type] || TYPE_META.general).label.toUpperCase()}
            </Tag>
            <img
              src={getGalleryImageUrl(activeEntry.item.image_path)}
              alt={activeEntry.item.title}
              style={{ width: '100%', maxHeight: 560, objectFit: 'contain', borderRadius: 8, background: '#f5f5f5' }}
            />
            <Divider style={{ margin: '16px 0' }} />
            {activeEntry.item.description && (
              <Paragraph style={{ fontSize: 15, color: '#444' }}>
                {activeEntry.item.description}
              </Paragraph>
            )}
            <Space size={8} style={{ color: '#718096' }}>
              <UserOutlined />
              <span>Uploaded by {activeEntry.item.user_name || 'KESCA Member'}</span>
            </Space>
          </div>
        ) : null}
      </Modal>

      {/* Upload Photo Modal */}
      <Modal
        title="Upload Gallery Photo"
        open={uploadOpen}
        onCancel={() => setUploadOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={form}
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
            <Input placeholder="e.g. Restaurant Hood Plenum Cleaning" maxLength={255} />
          </Form.Item>

          <Form.Item name="description" label="Description (optional)">
            <TextArea rows={3} placeholder="Add brief notes about the work performed..." />
          </Form.Item>

          <Form.Item name="image_type" label="Photo Type" rules={[{ required: true }]}>
            <Select onChange={(val) => setImageType(val)}>
              <Option value="general">General</Option>
              <Option value="before">Before</Option>
              <Option value="after">After</Option>
            </Select>
          </Form.Item>

          {(imageType === 'before' || imageType === 'after') && (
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
                  <Select placeholder="Select a pair from your submissions">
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
                loading={submitting}
                style={{ background: '#E67E22', borderColor: '#E67E22' }}
              >
                Submit Photo
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
