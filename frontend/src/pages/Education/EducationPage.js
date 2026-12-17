import React, { useState, useEffect } from 'react';
import { Row, Col, Typography, Card, Button, Tag, Space, Modal, Form, Input, Radio, message } from 'antd';
import {
  BookOutlined,
  CheckCircleOutlined,
  DollarCircleOutlined,
  SafetyCertificateOutlined,
  FireOutlined,
  GiftOutlined,
  ArrowRightOutlined,
  UsergroupAddOutlined,
} from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { getCourses, enrollCourse, getMyEnrollments } from '../../api/courses';
import { useAuth } from '../../context/AuthContext';
import SectionTitle from '../../components/common/SectionTitle';

const { Title, Paragraph, Text } = Typography;

const fallbackCourses = [
  {
    id: 'commercial-cooking-operations',
    title: 'Inspecting Ventilation Systems for Commercial Cooking Operations',
    subtitle: 'Supplementary Training for Inspectors (2022 Commercial Cooking Operations)',
    level: 'Inspectors, Contractors & Restaurant Owners',
    owner_price_label: 'Free',
    employee_price_label: 'Inquire',
    description:
      'This Air-Medics Inc. training course on Inspecting Ventilation Control Systems for Commercial Cooking Operations is designed to provide restaurant exhaust cleaning contractors, fire, health and building inspectors with state-of-the-art research and tools to ensure the maintenance of clean and healthy kitchen exhaust systems in commercial cooking operations.',
    highlights: [
      'Part 1 A: Course Introduction, Background, Objectives & Prerequisites',
      'Part 1 B: Understanding Inspection Goals & NFPA 96 Inspection Tasks',
      'Part 1 C: Identifying Fire Hazards, Exhaust Ducts, Make-Up Air & Water Disposal',
      'Part 1 D: Scheduling Inspections & Frequency Requirements (NFPA 96 Ch. 11)',
      'Part 2 & Part 3: System-Specific Inspections & Enforcement (Coming Soon)',
    ],
  },
  {
    id: 'duct-cleaning',
    title: 'Duct Cleaning',
    subtitle: 'Commercial Kitchen Exhaust, HVAC, Coils & Access Door Installation',
    level: 'Technicians & Crew Supervisors',
    owner_price_label: 'Free',
    employee_price_label: 'Inquire',
    description:
      'Practical field training manual covering duct cleaning procedures, high-pressure and manual kitchen exhaust cleaning, access door installation, coils and grilles, toilet exhaust ducts, vacuum setup, walk-in refrigeration systems, and fan coil units.',
    highlights: [
      'Module 1: General Duct & Return Air Cleaning Procedures',
      'Module 2: Access Door Installation (Latch, Sandwich & Sheet Metal) & Vacuum Setup',
      'Module 3: Two-Operator Kitchen Exhaust Pressure Washing & Manual Scraping',
      'Module 4: Walk-In Refrigeration & Fan Coil Unit Decontamination',
    ],
  },
];

export default function EducationPage() {
  const [courses, setCourses] = useState(fallbackCourses);
  const [enrollmentsByCourse, setEnrollmentsByCourse] = useState({});
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const { user } = useAuth();
  const navigate = useNavigate();

  const loadEnrollments = () => {
    if (!user) {
      setEnrollmentsByCourse({});
      return;
    }
    getMyEnrollments()
      .then((res) => {
        const list = (res && Array.isArray(res.enrollments)) ? res.enrollments : [];
        const map = {};
        for (const item of list) {
          if (!map[item.course_id]) {
            map[item.course_id] = item.status;
          }
        }
        setEnrollmentsByCourse(map);
      })
      .catch(() => {});
  };

  useEffect(() => {
    getCourses()
      .then((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          const merged = data.map((d, i) => ({
            ...fallbackCourses[i % fallbackCourses.length],
            ...d,
          }));
          setCourses(merged);
        }
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    loadEnrollments();
  }, [user]);

  const handleViewCourse = (course) => {
    if (!user) {
      message.info('Please sign in to view course details.');
      navigate('/login');
      return;
    }
    navigate(`/education/${course.id}`);
  };

  const handleEnrollClick = (course) => {
    if (!user) {
      message.info('Please sign in to enroll in a course.');
      navigate('/login');
      return;
    }
    setSelectedCourse(course);
    setModalOpen(true);
  };

  const handleEnrollSubmit = async (values) => {
    setSubmitting(true);
    try {
      await enrollCourse(selectedCourse.id, {
        applicant_type: values.applicant_type,
        notes: values.notes,
      });
      message.success('Enrollment submitted! Your request is pending admin approval.');
      setModalOpen(false);
      form.resetFields();
      loadEnrollments();
    } catch (err) {
      message.error(err.message || 'Could not complete enrollment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ paddingBottom: 60 }}>
      {/* Banner */}
      <div style={{ background: '#1B4F72', color: '#fff', padding: '60px 20px', textAlign: 'center' }}>
        <div className="container">
          <Tag color="#E67E22" style={{ marginBottom: 12, fontSize: 14, padding: '2px 10px' }}>
            Education &amp; Training
          </Tag>
          <Title level={1} style={{ color: '#fff', marginBottom: 16 }}>
            Accredited Kitchen Exhaust Education
          </Title>
          <Paragraph style={{ color: 'rgba(255,255,255,0.85)', fontSize: 18, maxWidth: 800, margin: '0 auto' }}>
            Education is our core mission. Business owners receive free access to understand the standard,
            while employees and technicians train to become licensed.
          </Paragraph>
        </div>
      </div>

      {/* Pricing Model Callout */}
      <section className="section" style={{ paddingTop: 40, paddingBottom: 24 }}>
        <div className="container">
          <Card
            style={{
              background: 'linear-gradient(135deg, #FFF9F0 0%, #FFF2E0 100%)',
              border: '2px solid #E67E22',
              borderRadius: 16,
            }}
            bodyStyle={{ padding: 28 }}
          >
            <Row gutter={[24, 16]} align="middle">
              <Col xs={24} md={16}>
                <Space style={{ marginBottom: 8 }}>
                  <Tag color="#E67E22" icon={<GiftOutlined />} style={{ fontSize: 14, padding: '4px 10px' }}>
                    BUSINESS OWNERS: FREE
                  </Tag>
                  <Tag color="#1B4F72" style={{ fontSize: 14, padding: '4px 10px' }}>
                    EMPLOYEES: INQUIRE FOR PRICING
                  </Tag>
                </Space>
                <Title level={3} style={{ color: '#1B4F72', marginTop: 4, marginBottom: 8 }}>
                  Free for Business Owners · Employee Training Available
                </Title>
                <Paragraph style={{ fontSize: 15, color: '#4A5568', margin: 0 }}>
                  Restaurant and building owners get free access to learn what the preventative maintenance code requires.
                  Employee and technician certification pricing is available upon inquiry.
                </Paragraph>
              </Col>
              <Col xs={24} md={8} style={{ textAlign: 'right' }}>
                <Link to="/contact">
                  <Button
                    type="primary"
                    size="large"
                    style={{ background: '#E67E22', borderColor: '#E67E22', fontWeight: 700, height: 48 }}
                  >
                    Inquire About Employee Pricing
                  </Button>
                </Link>
              </Col>
            </Row>
          </Card>
        </div>
      </section>

      {/* Courses Catalog */}
      <section className="section section-alt">
        <div className="container">
          <SectionTitle
            title="KESCA Training Courses"
            subtitle="Click any course to view the full curriculum, sections, and training materials."
          />
          <Row gutter={[32, 32]} justify="center">
            {courses.map((course) => {
              const items = course.highlights || (course.parts && course.parts[0] ? course.parts[0].sections.map((s) => s.title) : []);
              return (
                <Col xs={24} lg={12} key={course.id}>
                  <Card
                    hoverable
                    style={{
                      height: '100%',
                      borderRadius: 12,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                    bodyStyle={{ padding: 28 }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                        <Tag color="#1B4F72" style={{ fontSize: 13, padding: '2px 8px' }}>
                          {course.level}
                        </Tag>
                        <Space>
                          <Tag color="green">Owners: {course.owner_price_label || 'Free'}</Tag>
                          <Tag color="orange">Employees: {course.employee_price_label || 'Inquire'}</Tag>
                          {enrollmentsByCourse[course.id] === 'pending' && (
                            <Tag color="gold">Pending Approval</Tag>
                          )}
                          {enrollmentsByCourse[course.id] === 'enrolled' && (
                            <Tag color="cyan">Enrolled</Tag>
                          )}
                        </Space>
                      </div>

                      <Title level={3} style={{ color: '#1B4F72', marginTop: 4, marginBottom: 6 }}>
                        <span onClick={() => handleViewCourse(course)} style={{ color: '#1B4F72', cursor: 'pointer' }}>
                          {course.title}
                        </span>
                      </Title>
                      {course.subtitle && (
                        <Text type="secondary" style={{ display: 'block', marginBottom: 12, fontSize: 14 }}>
                          {course.subtitle}
                        </Text>
                      )}

                      <Paragraph style={{ color: '#555', fontSize: 15 }}>
                        {course.description}
                      </Paragraph>

                      <div style={{ margin: '16px 0', borderTop: '1px solid #f0f0f0', paddingTop: 12 }}>
                        <Text strong style={{ fontSize: 13, color: '#888', display: 'block', marginBottom: 8 }}>
                          Course Structure:
                        </Text>
                        {items.map((item, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
                            <CheckCircleOutlined style={{ color: '#27AE60', marginTop: 4 }} />
                            <Text style={{ fontSize: 14, color: '#4A5568' }}>{item}</Text>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #eee', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      <Button
                        type="primary"
                        block
                        onClick={() => handleViewCourse(course)}
                        style={{ flex: 1, background: '#1B4F72', borderColor: '#1B4F72', height: 44, fontWeight: 600 }}
                        icon={<BookOutlined />}
                      >
                        View Course Details
                      </Button>
                      <Button
                        onClick={() => handleEnrollClick(course)}
                        disabled={enrollmentsByCourse[course.id] === 'pending' || enrollmentsByCourse[course.id] === 'enrolled'}
                        style={{ height: 44, borderColor: '#E67E22', color: '#E67E22', fontWeight: 600 }}
                        icon={<ArrowRightOutlined />}
                      >
                        {enrollmentsByCourse[course.id] === 'pending'
                          ? 'Pending Approval'
                          : enrollmentsByCourse[course.id] === 'enrolled'
                          ? 'Enrolled'
                          : 'Enroll'}
                      </Button>
                    </div>
                  </Card>
                </Col>
              );
            })}
          </Row>
        </div>
      </section>

      {/* Economic Payback */}
      <section className="section">
        <div className="container">
          <SectionTitle
            title="The Economic Payback of Preventative Maintenance"
            subtitle="Properly trained cleaning crews save businesses far more than their service cost."
          />
          <Row gutter={[24, 24]}>
            <Col xs={24} sm={12} md={6}>
              <Card style={{ textAlign: 'center', height: '100%', borderRadius: 8 }}>
                <DollarCircleOutlined style={{ fontSize: 36, color: '#27AE60', marginBottom: 12 }} />
                <Title level={4} style={{ color: '#1B4F72' }}>Lower Electricity</Title>
                <Paragraph style={{ color: '#666', fontSize: 14 }}>
                  Clean fan impellers and ducts restore designed aerodynamic static pressure and reduce strain on motors.
                </Paragraph>
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card style={{ textAlign: 'center', height: '100%', borderRadius: 8 }}>
                <FireOutlined style={{ fontSize: 36, color: '#E67E22', marginBottom: 12 }} />
                <Title level={4} style={{ color: '#1B4F72' }}>Zero Fire Spread</Title>
                <Paragraph style={{ color: '#666', fontSize: 14 }}>
                  Removing combustible fuel from ductwork prevents cooking flare-ups from traveling through plenums into the roof.
                </Paragraph>
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card style={{ textAlign: 'center', height: '100%', borderRadius: 8 }}>
                <SafetyCertificateOutlined style={{ fontSize: 36, color: '#1B4F72', marginBottom: 12 }} />
                <Title level={4} style={{ color: '#1B4F72' }}>Insurance Coverage</Title>
                <Paragraph style={{ color: '#666', fontSize: 14 }}>
                  Commercial kitchen underwriters mandate NFPA 96 compliance. KESCA certificates protect claims from denial.
                </Paragraph>
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card style={{ textAlign: 'center', height: '100%', borderRadius: 8 }}>
                <UsergroupAddOutlined style={{ fontSize: 36, color: '#8E44AD', marginBottom: 12 }} />
                <Title level={4} style={{ color: '#1B4F72' }}>Avoid Lawsuits</Title>
                <Paragraph style={{ color: '#666', fontSize: 14 }}>
                  Eliminate foul odours, air stagnation, and health department shutdowns before public reputation suffers.
                </Paragraph>
              </Card>
            </Col>
          </Row>
        </div>
      </section>

      {/* Enrollment Modal */}
      <Modal
        title={`Enroll in ${selectedCourse?.title}`}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleEnrollSubmit} initialValues={{ applicant_type: 'owner' }}>
          <Form.Item name="applicant_type" label="Enrollment Type">
            <Radio.Group>
              <Radio value="owner">Business Owner (Free)</Radio>
              <Radio value="employee">Employee / Technician (Inquire for Pricing)</Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item name="notes" label="Notes (optional)">
            <Input.TextArea rows={3} placeholder="Company name, team size, or questions..." />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              block
              style={{ background: '#1B4F72', borderColor: '#1B4F72', height: 44 }}
            >
              Confirm Enrollment
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
