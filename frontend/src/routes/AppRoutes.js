import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from 'antd';
import TopBar from '../components/common/TopBar';
import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import Loading from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';

const { Content } = Layout;

const HomePage = lazy(() => import('../pages/Home/HomePage'));
const AboutPage = lazy(() => import('../pages/About/AboutPage'));
const StandardsPage = lazy(() => import('../pages/Standards/StandardsPage'));
const FindAProPage = lazy(() => import('../pages/FindAPro/FindAProPage'));
const CertificationPage = lazy(() => import('../pages/Certification/CertificationPage'));
const EducationPage = lazy(() => import('../pages/Education/EducationPage'));
const CourseDetailPage = lazy(() => import('../pages/Education/CourseDetailPage'));
const EventsPage = lazy(() => import('../pages/Events/EventsPage'));
const GalleryPage = lazy(() => import('../pages/Gallery/GalleryPage'));
const InquiryPage = lazy(() => import('../pages/Inquiry/InquiryPage'));
const ContactPage = lazy(() => import('../pages/Contact/ContactPage'));
const VerifyPage = lazy(() => import('../pages/Verify/VerifyPage'));
const LoginPage = lazy(() => import('../pages/Login/LoginPage'));
const AdminLoginPage = lazy(() => import('../pages/Admin/AdminLoginPage'));
const AdminPage = lazy(() => import('../pages/Admin/AdminPage'));
const CourseStructurePage = lazy(() => import('../pages/Admin/CourseStructurePage'));
const CourseContentPage = lazy(() => import('../pages/Admin/CourseContentPage'));
const AdminUsersPage = lazy(() => import('../pages/Admin/AdminUsersPage'));
const AdminGalleryPage = lazy(() => import('../pages/Admin/AdminGalleryPage'));

function PublicLayout({ children }) {
  return (
    <Layout style={{ minHeight: '100vh', background: '#fff' }}>
      <TopBar />
      <Header />
      <Content>{children}</Content>
      <Footer />
    </Layout>
  );
}

function RequireAdmin({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <Loading />;
  }
  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        {/* Admin routes — no public layout */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/course-structure/:courseId"
          element={
            <RequireAdmin>
              <CourseStructurePage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/course-content/:courseId"
          element={
            <RequireAdmin>
              <CourseContentPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RequireAdmin>
              <AdminUsersPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/gallery"
          element={
            <RequireAdmin>
              <AdminGalleryPage />
            </RequireAdmin>
          }
        />

        {/* Public routes */}
        <Route
          path="/*"
          element={
            <PublicLayout>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/standards" element={<StandardsPage />} />
                <Route path="/find-a-pro" element={<FindAProPage />} />
                <Route path="/certification" element={<CertificationPage />} />
                <Route path="/education" element={<EducationPage />} />
                <Route path="/education/:id" element={<CourseDetailPage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/gallery" element={<GalleryPage />} />
                <Route path="/inquiry" element={<InquiryPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/verify" element={<VerifyPage />} />
                <Route path="/login" element={<LoginPage />} />
              </Routes>
            </PublicLayout>
          }
        />
      </Routes>
    </Suspense>
  );
}
