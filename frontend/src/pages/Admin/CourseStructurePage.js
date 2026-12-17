import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Layout,
  Typography,
  Card,
  Tree,
  Button,
  Space,
  Input,
  Select,
  Tag,
  Modal,
  Alert,
  Spin,
  Empty,
  message,
} from 'antd';
import {
  ArrowLeftOutlined,
  PlusOutlined,
  DeleteOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  SaveOutlined,
  SafetyCertificateOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import { Link, useParams } from 'react-router-dom';
import { getCourseStructure, saveCourseStructure } from '../../api/courses';

const { Header, Content } = Layout;
const { Title, Text } = Typography;
const { Option } = Select;

function createTempId() {
  return `node_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function flattenWithContent(nodes, acc = []) {
  for (const node of nodes || []) {
    acc.push(node);
    if (node.children && node.children.length > 0) {
      flattenWithContent(node.children, acc);
    }
  }
  return acc;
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

function updateNodeInTree(nodes, id, updater) {
  return (nodes || []).map((node) => {
    if (node.id === id) {
      return updater(node);
    }
    if (node.children && node.children.length > 0) {
      return { ...node, children: updateNodeInTree(node.children, id, updater) };
    }
    return node;
  });
}

function deleteNodeInTree(nodes, id) {
  return (nodes || [])
    .filter((node) => node.id !== id)
    .map((node) => ({
      ...node,
      children: node.children ? deleteNodeInTree(node.children, id) : [],
    }));
}

function moveSiblingInTree(nodes, id, direction) {
  const idx = (nodes || []).findIndex((n) => n.id === id);
  if (idx !== -1) {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= nodes.length) {
      return nodes;
    }
    const copy = [...nodes];
    const [item] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, item);
    return copy.map((n, i) => ({ ...n, sort_order: i }));
  }

  return (nodes || []).map((node) => ({
    ...node,
    children: node.children ? moveSiblingInTree(node.children, id, direction) : [],
  }));
}

function normalizeSortOrder(nodes) {
  return (nodes || []).map((node, index) => ({
    ...node,
    sort_order: index,
    children: node.children ? normalizeSortOrder(node.children) : [],
  }));
}

const nodeTypeColors = {
  section: 'blue',
  content: 'green',
  quiz: 'orange',
};

export default function CourseStructurePage() {
  const { courseId } = useParams();
  const [nodes, setNodes] = useState([]);
  const [initialNodes, setInitialNodes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadStructure = useCallback(() => {
    setLoading(true);
    getCourseStructure(courseId)
      .then((res) => {
        const loaded = (res && Array.isArray(res.nodes)) ? res.nodes : [];
        setNodes(loaded);
        setInitialNodes(loaded);
      })
      .catch((err) => {
        message.error(err.message || 'Failed to load course structure.');
      })
      .finally(() => setLoading(false));
  }, [courseId]);

  useEffect(() => {
    loadStructure();
  }, [loadStructure]);

  const selectedNode = useMemo(
    () => (selectedId ? findNodeById(nodes, selectedId) : null),
    [nodes, selectedId]
  );

  const treeData = useMemo(() => {
    const convert = (list) =>
      (list || []).map((node) => ({
        key: node.id,
        title: (
          <Space size={8}>
            <Text strong={node.node_type === 'section'}>{node.title}</Text>
            <Tag color={nodeTypeColors[node.node_type] || 'default'} style={{ margin: 0 }}>
              {node.node_type}
            </Tag>
            {node.node_type === 'quiz' && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                (placeholder)
              </Text>
            )}
            {node.has_content && (
              <Tag color="cyan" style={{ margin: 0 }}>
                has content
              </Tag>
            )}
          </Space>
        ),
        children: node.children && node.children.length > 0 ? convert(node.children) : [],
      }));
    return convert(nodes);
  }, [nodes]);

  const handleAddRootNode = () => {
    const newNode = {
      id: createTempId(),
      course_id: courseId,
      parent_id: null,
      title: 'New Section',
      node_type: 'section',
      sort_order: nodes.length,
      has_content: false,
      children: [],
    };
    setNodes((prev) => normalizeSortOrder([...prev, newNode]));
    setSelectedId(newNode.id);
  };

  const handleAddChildNode = () => {
    if (!selectedNode) return;
    const newChild = {
      id: createTempId(),
      course_id: courseId,
      parent_id: selectedNode.id,
      title: 'New Node',
      node_type: 'content',
      sort_order: (selectedNode.children || []).length,
      has_content: false,
      children: [],
    };
    setNodes((prev) =>
      normalizeSortOrder(
        updateNodeInTree(prev, selectedNode.id, (n) => ({
          ...n,
          children: [...(n.children || []), newChild],
        }))
      )
    );
    setSelectedId(newChild.id);
  };

  const handleRename = (newTitle) => {
    if (!selectedNode) return;
    setNodes((prev) =>
      updateNodeInTree(prev, selectedNode.id, (n) => ({ ...n, title: newTitle }))
    );
  };

  const handleNodeTypeChange = (nodeType) => {
    if (!selectedNode) return;
    setNodes((prev) =>
      updateNodeInTree(prev, selectedNode.id, (n) => ({ ...n, node_type: nodeType }))
    );
  };

  const handleDeleteNode = () => {
    if (!selectedNode) return;
    setNodes((prev) => normalizeSortOrder(deleteNodeInTree(prev, selectedNode.id)));
    setSelectedId(null);
  };

  const handleMove = (direction) => {
    if (!selectedNode) return;
    setNodes((prev) => normalizeSortOrder(moveSiblingInTree(prev, selectedNode.id, direction)));
  };

  const performSave = async (normalized) => {
    setSaving(true);
    try {
      const res = await saveCourseStructure(courseId, normalized);
      const saved = (res && Array.isArray(res.nodes)) ? res.nodes : normalized;
      setNodes(saved);
      setInitialNodes(saved);
      message.success('Course structure saved.');
    } catch (err) {
      message.error(err.message || 'Failed to save course structure.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    const normalized = normalizeSortOrder(nodes);
    const currentIds = new Set(flattenWithContent(normalized).map((n) => n.id));
    const removedWithContent = flattenWithContent(initialNodes).filter(
      (n) => n.has_content && !currentIds.has(n.id)
    );

    if (removedWithContent.length > 0) {
      Modal.confirm({
        title: 'Removed Nodes Have Content',
        icon: <ExclamationCircleOutlined />,
        content: (
          <div>
            <p>
              The following removed nodes have existing content. Saving will detach their content:
            </p>
            <ul>
              {removedWithContent.map((n) => (
                <li key={n.id}>
                  <strong>{n.title}</strong>
                </li>
              ))}
            </ul>
          </div>
        ),
        okText: 'Confirm & Save',
        okType: 'danger',
        cancelText: 'Cancel',
        onOk: () => performSave(normalized),
      });
      return;
    }

    performSave(normalized);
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
            Course Structure Editor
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
            onClick={handleSave}
            style={{ background: '#E67E22', borderColor: '#E67E22' }}
          >
            Save Structure
          </Button>
        </Space>
      </Header>

      <Content style={{ padding: 32, background: '#F4F6F9' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ marginBottom: 20 }}>
            <Title level={3} style={{ color: '#1B4F72', margin: 0 }}>
              Course: {courseId}
            </Title>
            <Text type="secondary">
              Organize sections, content nodes, and quiz placeholders. Click a node to edit or reorder it.
            </Text>
          </div>

          {loading ? (
            <Card style={{ textAlign: 'center', padding: 60 }}>
              <Spin size="large" tip="Loading course structure..." />
            </Card>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24, alignItems: 'start' }}>
              {/* Tree Card */}
              <Card
                title="Course Node Tree"
                extra={
                  <Button
                    type="primary"
                    size="small"
                    icon={<PlusOutlined />}
                    onClick={handleAddRootNode}
                    style={{ background: '#1B4F72', borderColor: '#1B4F72' }}
                  >
                    Add Root Node
                  </Button>
                }
              >
                {treeData.length > 0 ? (
                  <Tree
                    showLine
                    defaultExpandAll
                    selectedKeys={selectedId ? [selectedId] : []}
                    onSelect={(keys) => setSelectedId(keys[0] || null)}
                    treeData={treeData}
                  />
                ) : (
                  <Empty description="No nodes yet. Add a root node to start." />
                )}
              </Card>

              {/* Node Inspector Card */}
              <Card title="Selected Node">
                {selectedNode ? (
                  <Space direction="vertical" size={14} style={{ width: '100%' }}>
                    <div>
                      <Text strong style={{ display: 'block', marginBottom: 4 }}>
                        Title
                      </Text>
                      <Input
                        value={selectedNode.title}
                        onChange={(e) => handleRename(e.target.value)}
                        placeholder="Node title"
                      />
                    </div>

                    <div>
                      <Text strong style={{ display: 'block', marginBottom: 4 }}>
                        Node Type
                      </Text>
                      <Select
                        value={selectedNode.node_type}
                        onChange={handleNodeTypeChange}
                        style={{ width: '100%' }}
                      >
                        <Option value="section">Section</Option>
                        <Option value="content">Content</Option>
                        <Option value="quiz">Quiz (Placeholder)</Option>
                      </Select>
                      {selectedNode.node_type === 'quiz' && (
                        <Alert
                          message="Quiz placeholder only — quiz configuration is not available yet."
                          type="info"
                          showIcon
                          style={{ marginTop: 8 }}
                        />
                      )}
                    </div>

                    <Space wrap>
                      <Button icon={<PlusOutlined />} onClick={handleAddChildNode}>
                        Add Child
                      </Button>
                      <Button icon={<ArrowUpOutlined />} onClick={() => handleMove('up')}>
                        Move Up
                      </Button>
                      <Button icon={<ArrowDownOutlined />} onClick={() => handleMove('down')}>
                        Move Down
                      </Button>
                    </Space>

                    <Button
                      danger
                      block
                      icon={<DeleteOutlined />}
                      onClick={handleDeleteNode}
                    >
                      Delete Node
                    </Button>
                  </Space>
                ) : (
                  <Text type="secondary">
                    Select a node from the tree to rename, change its type, move, add a child, or delete.
                  </Text>
                )}
              </Card>
            </div>
          )}
        </div>
      </Content>
    </Layout>
  );
}
