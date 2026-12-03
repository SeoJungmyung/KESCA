import React, { useState, useEffect } from 'react';
import { Typography, Card, Collapse, Tag, Space, Button, Alert, Spin, Breadcrumb } from 'antd';
import { ArrowLeftOutlined, BookOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { Link, useParams } from 'react-router-dom';
import { getCourse } from '../../api/courses';

const { Title, Paragraph, Text } = Typography;
const { Panel } = Collapse;

export default function CourseDetailPage() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    getCourse(id)
      .then((data) => {
        setCourse(data);
        setError('');
      })
      .catch((err) => {
        setError(err.message || 'Could not load course details.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <Spin size="large" tip="Loading course..." />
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

          {(course.parts || []).map((part, pIdx) => (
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
          ))}
        </div>
      </section>
    </div>
  );
}

