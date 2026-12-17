import { api } from './client';

export const getCourses = () => api.get('/courses.php');
export const getCourse = (id) => api.get(`/courses.php?id=${encodeURIComponent(id)}`);
export const enrollCourse = (courseId, payload = {}) =>
  api.post('/enrollments.php', { course_id: courseId, ...payload });
export const getMyEnrollments = () => api.get('/enrollments.php');
export const getAdminDashboard = () => api.get('/admin/dashboard.php');
export const approveEnrollment = (enrollmentId) =>
  api.post('/admin/approve-enrollment.php', { enrollment_id: enrollmentId });
export const getAdminUsers = () => api.get('/admin/users.php');
export const updateAdminUser = (payload) =>
  api.post('/admin/users.php', { action: 'update_user', ...payload });
export const syncUserEnrollments = (userId, courseIds) =>
  api.post('/admin/users.php', { action: 'sync_enrollments', user_id: userId, course_ids: courseIds });
export const getCourseStructure = (courseId) =>
  api.get(`/course-structure.php?course_id=${encodeURIComponent(courseId)}`);
export const saveCourseStructure = (courseId, nodes) =>
  api.post('/course-structure.php', { course_id: courseId, nodes });
export const getNodeContent = (nodeId) =>
  api.get(`/node-content.php?node_id=${encodeURIComponent(nodeId)}`);
export const getNodeContentHistory = (nodeId) =>
  api.get(`/node-content-history.php?node_id=${encodeURIComponent(nodeId)}`);
export const saveNodeContent = (nodeId, body) =>
  api.post('/node-content.php', { node_id: nodeId, body });
export const restoreNodeContent = (nodeId, versionId) =>
  api.post('/node-content-restore.php', { node_id: nodeId, version_id: versionId });
