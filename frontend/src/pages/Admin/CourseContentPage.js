import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Layout,
  Typography,
  Card,
  Tree,
  Button,
  Space,
  Input,
  Upload,
  Segmented,
  List,
  Modal,
  Tag,
  Spin,
  Empty,
  message,
} from 'antd';
import {
  ArrowLeftOutlined,
  UploadOutlined,
  SaveOutlined,
  EyeOutlined,
  RollbackOutlined,
  FileTextOutlined,
  SafetyCertificateOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import { Link, useParams } from 'react-router-dom';
import mammoth from 'mammoth';
import {
  getCourseStructure,
  getNodeContent,
  getNodeContentHistory,
  saveNodeContent,
  restoreNodeContent,
} from '../../api/courses';

const { Header, Content } = Layout;
const { Title, Text } = Typography;
const { TextArea } = Input;

function filterContentTree(nodes) {
  const result = [];
  for (const node of nodes || []) {
    const filteredChildren = filterContentTree(node.children || []);
    if (node.node_type === 'content') {
      result.push({ ...node, children: filteredChildren });
    } else if (filteredChildren.length > 0) {
      result.push({ ...node, children: filteredChildren });
    }
  }
  return result;
}

function findNodeById(nodes, id) {
  for (const node of nodes || []) {
    if (node.id === id) return node;
    if (node.children && node.children.length > 0) {
      const found = findNodeById(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

const previewBoxStyle = {
  border: '1px solid #E2E8F0',
  borderRadius: 8,
  padding: 24,
  minHeight: 360,
  background: '#fff',
  color: '#333',
  fontSize: 15,
  lineHeight: 1.7,
  overflowWrap: 'break-word',
};

export default function CourseContentPage() {
  const { courseId } = useParams();
  const [rawNodes, setRawNodes] = useState([]);
  const [loadingTree, setLoadingTree] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  const [body, setBody] = useState('');
  const [versions, setVersions] = useState([]);
  const [loadingContent, setLoadingContent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [viewMode, setViewMode] = useState('preview');
  const [previewVersion, setPreviewVersion] = useState(null);

  const loadTree = useCallback(() => {
    setLoadingTree(true);
    getCourseStructure(courseId)
      .then((res) => {
        const loaded = res && Array.isArray(res.nodes) ? res.nodes : [];
        setRawNodes(loaded);
      })
      .catch((err) => {
        message.error(err.message || 'Failed to load course nodes.');
      })
      .finally(() => setLoadingTree(false));
  }, [courseId]);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  const contentTreeNodes = useMemo(() => filterContentTree(rawNodes), [rawNodes]);

  const selectedNode = useMemo(
    () => (selectedId ? findNodeById(contentTreeNodes, selectedId) : null),
    [contentTreeNodes, selectedId]
  );

  const treeData = useMemo(() => {
    const convert = (list) =>
      (list || []).map((node) => ({
        key: node.id,
        selectable: node.node_type === 'content',
        title: (
          <Space size={6}>
            <FileTextOutlined
              style={{ color: node.node_type === 'content' ? '#27AE60' : '#888' }}
            />
            <Text strong={node.node_type === 'content'} type={node.node_type === 'content' ? undefined : 'secondary'}>
              {node.title}
            </Text>
          </Space>
        ),
        children: node.children && node.children.length > 0 ? convert(node.children) : [],
      }));
    return convert(contentTreeNodes);
  }, [contentTreeNodes]);

  const handleSelectNode = (keys) => {
    const nodeId = keys[0];
    if (!nodeId) return;
    const node = findNodeById(contentTreeNodes, nodeId);
    if (!node || node.node_type !== 'content') return;

    setSelectedId(nodeId);
    setLoadingContent(true);
    Promise.all([getNodeContent(nodeId), getNodeContentHistory(nodeId)])
      .then(([contentRes, historyRes]) => {
        setBody((contentRes && contentRes.body) || '');
        setVersions((historyRes && Array.isArray(historyRes.versions)) ? historyRes.versions : []);
      })
      .catch((err) => {
        message.error(err.message || 'Failed to load node content.');
      })
      .finally(() => setLoadingContent(false));
  };

  const handleFileUpload = async (file) => {
    const name = (file.name || '').toLowerCase();
    try {
      if (name.endsWith('.docx')) {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        setBody(result.value || '');
        setViewMode('preview');
        message.success(`Loaded ${file.name} and converted to HTML.`);
      } else if (
        name.endsWith('.html') ||
        name.endsWith('.htm') ||
        name.endsWith('.txt') ||
        name.endsWith('.md')
      ) {
        const text = await file.text();
        setBody(text);
        setViewMode('preview');
        message.success(`Loaded ${file.name}.`);
      } else {
        message.error('Unsupported file type. Please upload .docx, .html, .txt, or .md.');
      }
    } catch (err) {
      message.error(err.message || 'Failed to parse uploaded file.');
    }
    return false;
  };

  const handleSave = async () => {
    if (!selectedNode) return;
    setSaving(true);
    try {
      await saveNodeContent(selectedNode.id, body);
      const historyRes = await getNodeContentHistory(selectedNode.id);
      setVersions((historyRes && Array.isArray(historyRes.versions)) ? historyRes.versions : []);
      message.success('Content saved as a new version.');
    } catch (err) {
      message.error(err.message || 'Failed to save content.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async (version) => {
    if (!selectedNode) return;
    setSaving(true);
    try {
      const res = await restoreNodeContent(selectedNode.id, version.id);
      setBody((res && res.body) || version.body || '');
      setVersions((res && Array.isArray(res.versions)) ? res.versions : []);
      message.success('Version restored.');
    } catch (err) {
      message.error(err.message || 'Failed to restore version.');
    } finally {
      setSaving(false);
    }
  };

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
            Course Content Manager
          </Title>
        </Space>
        <Space size={12}>
          <Link to="/admin">
            <Button icon={<ArrowLeftOutlined />} ghost>
              Back to Admin
            </Button>
          </Link>
          <Button
            type="primary"
            icon={<SaveOutlined />}
            loading={saving}
            disabled={!selectedNode}
            onClick={handleSave}
            style={{ background: '#E67E22', borderColor: '#E67E22' }}
          >
            Save New Version
          </Button>
        </Space>
      </Header>

      <Content style={{ padding: 24, background: '#F4F6F9' }}>
        <div style={{ maxWidth: 1360, margin: '0 auto' }}>
          <div style={{ marginBottom: 16 }}>
            <Title level={3} style={{ color: '#1B4F72', margin: 0 }}>
              Course: {courseId}
            </Title>
            <Text type="secondary">
              Select a content node on the left to upload, edit, preview, and manage version history.
            </Text>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr 320px', gap: 20, alignItems: 'start' }}>
            {/* Left: Content Nodes Tree */}
            <Card title="Content Nodes" size="small">
              {loadingTree ? (
                <div style={{ textAlign: 'center', padding: 32 }}>
                  <Spin />
                </div>
              ) : treeData.length > 0 ? (
                <Tree
                  showLine
                  defaultExpandAll
                  selectedKeys={selectedId ? [selectedId] : []}
                  onSelect={handleSelectNode}
                  treeData={treeData}
                />
              ) : (
                <Empty description="No content nodes found in this course structure." />
              )}
            </Card>

            {/* Center: Upload + Editor + Preview */}
            <Card
              title={selectedNode ? selectedNode.title : 'Content Editor & Preview'}
              extra={
                selectedNode && (
                  <Space>
                    <Upload
                      accept=".docx,.html,.htm,.txt,.md"
                      showUploadList={false}
                      beforeUpload={handleFileUpload}
                    >
                      <Button icon={<UploadOutlined />}>Upload File</Button>
                    </Upload>
                    <Segmented
                      value={viewMode}
                      onChange={setViewMode}
                      options={[
                        { label: 'Edit', value: 'edit' },
                        { label: 'Preview', value: 'preview' },
                        { label: 'Split', value: 'split' },
                      ]}
                    />
                  </Space>
                )
              }
            >
              {!selectedNode ? (
                <Empty description="Select a content node from the left tree to edit its body." />
              ) : loadingContent ? (
                <div style={{ textAlign: 'center', padding: 48 }}>
                  <Spin tip="Loading content..." />
                </div>
              ) : (
                <Space direction="vertical" size={16} style={{ width: '100%' }}>
                  {(viewMode === 'edit' || viewMode === 'split') && (
                    <div>
                      <Text strong style={{ display: 'block', marginBottom: 6 }}>
                        HTML / Text Body
                      </Text>
                      <TextArea
                        rows={viewMode === 'split' ? 10 : 16}
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder="Upload a .docx/.html/.txt/.md file or type/edit HTML content here..."
                        style={{ fontFamily: 'monospace', fontSize: 13 }}
                      />
                    </div>
                  )}

                  {(viewMode === 'preview' || viewMode === 'split') && (
                    <div>
                      <Text strong style={{ display: 'block', marginBottom: 6 }}>
                        Course Detail Rendered Preview
                      </Text>
                      <div
                        style={previewBoxStyle}
                        dangerouslySetInnerHTML={{
                          __html: body || '<p style="color:#999;">No content yet.</p>',
                        }}
                      />
                    </div>
                  )}
                </Space>
              )}
            </Card>

            {/* Right: Version History Panel */}
            <Card
              title={
                <Space>
                  <HistoryOutlined />
                  <span>Version History</span>
                </Space>
              }
              size="small"
            >
              {!selectedNode ? (
                <Text type="secondary">Select a content node to view its versions.</Text>
              ) : versions.length === 0 ? (
                <Empty description="No saved versions yet." />
              ) : (
                <List
                  size="small"
                  dataSource={versions}
                  renderItem={(v, idx) => (
                    <List.Item
                      actions={[
                        <Button
                          key="preview"
                          type="link"
                          size="small"
                          icon={<EyeOutlined />}
                          onClick={() => setPreviewVersion(v)}
                        >
                          Preview
                        </Button>,
                        <Button
                          key="restore"
                          type="link"
                          size="small"
                          icon={<RollbackOutlined />}
                          onClick={() => handleRestore(v)}
                        >
                          Restore
                        </Button>,
                      ]}
                    >
                      <List.Item.Meta
                        title={
                          <Space size={6}>
                            <Text strong>v{v.version || versions.length - idx}</Text>
                            {(v.is_current === 1 || v.is_current === '1' || idx === 0) && (
                              <Tag color="green">Current</Tag>
                            )}
                          </Space>
                        }
                        description={
                          <div style={{ fontSize: 12 }}>
                            <div>{v.created_at}</div>
                            <div>Author: {v.created_by || v.author_name || 'Admin'}</div>
                          </div>
                        }
                      />
                    </List.Item>
                  )}
                />
              )}
            </Card>
          </div>
        </div>
      </Content>

      {/* Version Preview Modal */}
      <Modal
        title={
          previewVersion
            ? `Version Preview — v${previewVersion.version || ''} (${previewVersion.created_at}, ${previewVersion.created_by || previewVersion.author_name || 'Admin'})`
            : 'Version Preview'
        }
        open={Boolean(previewVersion)}
        onCancel={() => setPreviewVersion(null)}
        width={760}
        footer={[
          <Button key="close" onClick={() => setPreviewVersion(null)}>
            Close
          </Button>,
          previewVersion && (
            <Button
              key="restore"
              type="primary"
              icon={<RollbackOutlined />}
              style={{ background: '#E67E22', borderColor: '#E67E22' }}
              onClick={() => {
                const v = previewVersion;
                setPreviewVersion(null);
                handleRestore(v);
              }}
            >
              Restore This Version
            </Button>
          ),
        ]}
      >
        <div
          style={previewBoxStyle}
          dangerouslySetInnerHTML={{
            __html: (previewVersion && previewVersion.body) || '<p style="color:#999;">Empty version.</p>',
          }}
        />
      </Modal>
    </Layout>
  );
}
