import React, { useState, useEffect, useCallback } from 'react';
import { Typography, Card, Collapse, Tag, Space, Button, Alert, Spin, Breadcrumb, Result } from 'antd';
import { ArrowLeftOutlined, BookOutlined, ClockCircleOutlined, FileTextOutlined } from '@ant-design/icons';
import { Link, useParams } from 'react-router-dom';
import { getCourse, getCourseStructure, getNodeContent, getMyEnrollments } from '../../api/courses';
import { useAuth } from '../../context/AuthContext';

const { Title, Paragraph, Text } = Typography;
const { Panel } = Collapse;

export default function CourseDetailPage() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [course, setCourse] = useState(null);
  const [structureNodes, setStructureNodes] = useState([]);
  const [useFallback, setUseFallback] = useState(false);
  const [loading, setLoading] = useState(true);
  const [accessState, setAccessState] = useState('checking'); // 'allowed' | 'unauthenticated' | 'pending' | 'forbidden'
  const [error, setError] = useState('');

  // Map of nodeId -> { loading, body, error }
  const [nodeContents, setNodeContents] = useState({});

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setAccessState('unauthenticated');
      setLoading(false);
      return;
    }

    setLoading(true);
    setNodeContents({});
    setUseFallback(false);
    setError('');

    const allowedRoles = ['admin', 'educator', 'business', 'inspector'];

    const checkAndLoad = async () => {
      try {
        if (user.role !== 'admin') {
          const enrollRes = await getMyEnrollments().catch(() => ({ enrollments: [] }));
          const list = enrollRes && Array.isArray(enrollRes.enrollments) ? enrollRes.enrollments : [];
          const match = list.find((e) => e.course_id === id);

          if (match && match.status === 'pending') {
            setAccessState('pending');
            setLoading(false);
            return;
          }

          if (!allowedRoles.includes(user.role) || !match || match.status !== 'enrolled') {
            setAccessState('forbidden');
            setLoading(false);
            return;
          }
        }

        const [courseData, structureRes] = await Promise.all([
          getCourse(id),
          getCourseStructure(id).catch(() => null),
        ]);

        setCourse(courseData);
        setAccessState('allowed');
        const nodes = structureRes && Array.isArray(structureRes.nodes) ? structureRes.nodes : [];
        if (nodes.length > 0) {
          setStructureNodes(nodes);
          setUseFallback(false);
        } else {
          setStructureNodes([]);
          setUseFallback(true);
        }
      } catch (err) {
        if (err && err.code === 'ENROLLMENT_PENDING') {
          setAccessState('pending');
        } else if (err && err.status === 403) {
          setAccessState('forbidden');
        } else if (err && err.status === 401) {
          setAccessState('unauthenticated');
        } else {
          setError((err && err.message) || 'Could not load course details.');
        }
      } finally {
        setLoading(false);
      }
    };

    checkAndLoad();
  }, [id, user, authLoading]);

  const loadContentForNode = useCallback(
    (nodeId) => {
      if (!nodeId || nodeContents[nodeId]?.loaded || nodeContents[nodeId]?.loading) {
        return;
      }
      setNodeContents((prev) => ({
        ...prev,
        [nodeId]: { loading: true, body: '', error: '', loaded: false },
      }));
      getNodeContent(nodeId)
        .then((res) => {
          setNodeContents((prev) => ({
            ...prev,
            [nodeId]: {
              loading: false,
              body: (res && res.body) || '',
              error: '',
              loaded: true,
            },
          }));
        })
        .catch((err) => {
          setNodeContents((prev) => ({
            ...prev,
            [nodeId]: {
              loading: false,
              body: '',
              error: err.message || 'Unable to load content.',
              loaded: false,
            },
          }));
        });
    },
    [nodeContents]
  );

  const handleContentCollapseChange = (activeKeys) => {
    const keys = Array.isArray(activeKeys) ? activeKeys : [activeKeys];
    keys.forEach((key) => {
      if (key) loadContentForNode(key);
    });
  };

  const renderContentBody = (nodeId) => {
    const state = nodeContents[nodeId];
    if (!state || state.loading) {
      return (
        <div style={{ padding: '16px 0', textAlign: 'center' }}>
          <Spin tip="Loading content..." />
        </div>
      );
    }
    if (state.error) {
      return <Alert type="warning" showIcon message={state.error} />;
    }
    if (!state.body || state.body.trim() === '') {
      return <Text type="secondary">Coming Soon</Text>;
    }
    return (
      <div
        style={{
          color: '#333',
          fontSize: 15,
          lineHeight: 1.7,
        }}
        dangerouslySetInnerHTML={{ __html: state.body }}
      />
    );
  };

  const renderNodeChildren = (children) => {
    if (!children || children.length === 0) {
      return (
        <Alert
          message="Coming Soon"
          description="This section is currently in preparation."
          type="info"
          showIcon
        />
      );
    }

    // Group contiguous content/quiz nodes into Collapse, and render nested sections as Cards
    return (
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        {children.map((node) => {
          if (node.node_type === 'section') {
            return (
              <Card
                key={node.id}
                size="small"
                title={
                  <Space>
                    <BookOutlined style={{ color: '#1B4F72' }} />
                    <Text strong style={{ color: '#1B4F72' }}>{node.title}</Text>
                  </Space>
                }
                style={{ borderRadius: 8 }}
              >
                {renderNodeChildren(node.children)}
              </Card>
            );
          }

          if (node.node_type === 'quiz') {
            return (
              <Collapse key={node.id} style={{ background: '#F8FAFC' }}>
                <Panel
                  key={node.id}
                  collapsible="disabled"
                  showArrow={false}
                  header={
                    <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                      <Text type="secondary">{node.title} — Quiz (coming soon)</Text>
                      <Tag color="default">Quiz</Tag>
                    </Space>
                  }
                />
              </Collapse>
            );
          }

          // content node: loads body via getNodeContent(nodeId) when opened
          return (
            <Collapse
              key={node.id}
              onChange={handleContentCollapseChange}
              style={{ background: '#fff' }}
            >
              <Panel
                key={node.id}
                header={
                  <Space>
                    <FileTextOutlined style={{ color: '#1B4F72' }} />
                    <Text strong style={{ color: '#1B4F72', fontSize: 16 }}>
                      {node.title}
                    </Text>
                  </Space>
                }
              >
                {renderContentBody(node.id)}
                {node.children && node.children.length > 0 && (
                  <div style={{ marginTop: 16 }}>{renderNodeChildren(node.children)}</div>
                )}
              </Panel>
            </Collapse>
          );
        })}
      </Space>
    );
  };

  if (loading || authLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <Spin size="large" tip="Loading course..." />
      </div>
    );
  }

  if (accessState === 'unauthenticated') {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <Result
          status="info"
          title="Sign In Required"
          subTitle="Please sign in and enroll in this course to view course materials."
          extra={
            <Space>
              <Link to="/login">
                <Button type="primary" style={{ background: '#1B4F72' }}>
                  Sign In
                </Button>
              </Link>
              <Link to="/education">
                <Button>Back to Education</Button>
              </Link>
            </Space>
          }
        />
      </div>
    );
  }

  if (accessState === 'pending') {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <Result
          status="info"
          icon={<ClockCircleOutlined style={{ color: '#E67E22' }} />}
          title="Enrollment Pending Approval"
          subTitle="Your enrollment request for this course has been received and is pending admin approval. You will be able to view the course content once approved."
          extra={
            <Link to="/education">
              <Button type="primary" style={{ background: '#1B4F72' }}>
                Back to Education
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  if (accessState === 'forbidden') {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <Result
          status="403"
          title="Enrollment Required"
          subTitle="Approved enrollment is required to view this course. Visitor accounts must enroll and wait for admin approval."
          extra={
            <Link to="/education">
              <Button type="primary" style={{ background: '#1B4F72' }}>
                Back to Education
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <Alert
          message="Course Not Found"
          description={error || 'The requested course could not be found.'}
          type="error"
          showIcon
          action={
            <Link to="/education">
              <Button type="primary">Back to Education</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 60 }}>
      {/* Banner */}
      <div style={{ background: '#1B4F72', color: '#fff', padding: '48px 20px' }}>
        <div className="container">
          <Breadcrumb
            style={{ marginBottom: 16 }}
            items={[
              { title: <Link to="/" style={{ color: 'rgba(255,255,255,0.75)' }}>Home</Link> },
              { title: <Link to="/education" style={{ color: 'rgba(255,255,255,0.75)' }}>Education</Link> },
              { title: <span style={{ color: '#fff' }}>{course.title}</span> },
            ]}
          />
          <Space style={{ marginBottom: 12 }} wrap>
            <Tag color="#E67E22">{course.level}</Tag>
            <Tag color="green">Business Owners: {course.owner_price_label || 'Free'}</Tag>
            <Tag color="orange">Employees: {course.employee_price_label || 'Inquire'}</Tag>
          </Space>
          <Title level={1} style={{ color: '#fff', marginBottom: 8 }}>
            {course.title}
          </Title>
          {course.subtitle && (
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 16, display: 'block', marginBottom: 16 }}>
              {course.subtitle}
            </Text>
          )}
          <Paragraph style={{ color: 'rgba(255,255,255,0.85)', fontSize: 16, maxWidth: 850, marginBottom: 0 }}>
            {course.description}
          </Paragraph>
        </div>
      </div>

      {/* Course Content */}
      <section className="section">
        <div className="container">
          <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <Link to="/education">
              <Button icon={<ArrowLeftOutlined />}>Back to All Courses</Button>
            </Link>
            <Link to="/contact">
              <Button type="primary" style={{ background: '#E67E22', borderColor: '#E67E22' }}>
                Inquire About Employee Enrollment
              </Button>
            </Link>
          </div>

          {!useFallback && structureNodes.length > 0 ? (
            structureNodes.map((node) => {
              if (node.node_type === 'section') {
                const hasChildren = node.children && node.children.length > 0;
                return (
                  <Card
                    key={node.id}
                    style={{ marginBottom: 28, borderRadius: 12 }}
                    title={
                      <Space wrap>
                        <BookOutlined style={{ color: '#1B4F72' }} />
                        <span style={{ color: '#1B4F72', fontWeight: 700 }}>{node.title}</span>
                        {hasChildren ? (
                          <Tag color="green">Available</Tag>
                        ) : (
                          <Tag color="default" icon={<ClockCircleOutlined />}>
                            Coming Soon
                          </Tag>
                        )}
                      </Space>
                    }
                  >
                    {renderNodeChildren(node.children)}
                  </Card>
                );
              }

              if (node.node_type === 'quiz') {
                return (
                  <Card key={node.id} style={{ marginBottom: 20, borderRadius: 12, background: '#F8FAFC' }}>
                    <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                      <Text type="secondary">{node.title} — Quiz (coming soon)</Text>
                      <Tag color="default">Quiz</Tag>
                    </Space>
                  </Card>
                );
              }

              return (
                <Card key={node.id} style={{ marginBottom: 20, borderRadius: 12 }}>
                  <Collapse onChange={handleContentCollapseChange} style={{ background: '#fff' }}>
                    <Panel
                      key={node.id}
                      header={
                        <Space>
                          <FileTextOutlined style={{ color: '#1B4F72' }} />
                          <Text strong style={{ color: '#1B4F72', fontSize: 16 }}>
                            {node.title}
                          </Text>
                        </Space>
                      }
                    >
                      {renderContentBody(node.id)}
                    </Panel>
                  </Collapse>
                </Card>
              );
            })
          ) : (
            (course.parts || []).map((part, pIdx) => (
              <Card
                key={pIdx}
                style={{ marginBottom: 28, borderRadius: 12 }}
                title={
                  <Space wrap>
                    <BookOutlined style={{ color: '#1B4F72' }} />
                    <span style={{ color: '#1B4F72', fontWeight: 700 }}>{part.title}</span>
                    {part.status === 'coming_soon' ? (
                      <Tag color="default" icon={<ClockCircleOutlined />}>
                        Coming Soon
                      </Tag>
                    ) : (
                      <Tag color="green">Available</Tag>
                    )}
                  </Space>
                }
              >
                {part.status === 'coming_soon' ? (
                  <div>
                    <Alert
                      message="Coming Soon"
                      description={part.note || 'This section is currently in preparation.'}
                      type="info"
                      showIcon
                      style={{ marginBottom: 16 }}
                    />
                    <Space direction="vertical" style={{ width: '100%' }}>
                      {(part.sections || []).map((sec, sIdx) => (
                        <Card key={sIdx} size="small" style={{ background: '#F8FAFC' }}>
                          <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                            <Text strong style={{ color: '#1B4F72' }}>{sec.title}</Text>
                            <Tag color="default">Coming Soon</Tag>
                          </Space>
                        </Card>
                      ))}
                    </Space>
                  </div>
                ) : (
                  <Collapse defaultActiveKey={['0']} style={{ background: '#fff' }}>
                    {(part.sections || []).map((sec, sIdx) => (
                      <Panel
                        key={String(sIdx)}
                        header={
                          <Text strong style={{ color: '#1B4F72', fontSize: 16 }}>
                            {sec.title}
                          </Text>
                        }
                      >
                        {(sec.subsections || []).map((sub, subIdx) => (
                          <div key={subIdx} style={{ marginBottom: 20 }}>
                            <Title level={5} style={{ color: '#1B4F72', marginBottom: 8 }}>
                              {sub.heading}
                            </Title>
                            <Paragraph
                              style={{
                                whiteSpace: 'pre-line',
                                color: '#333',
                                fontSize: 15,
                                lineHeight: 1.7,
                              }}
                            >
                              {sub.content}
                            </Paragraph>
                          </div>
                        ))}
                      </Panel>
                    ))}
                  </Collapse>
                )}
              </Card>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
