import { api } from './client';

export const getCourses = () => api.get('/courses.php');
export const getCourse = (id) => api.get(`/courses.php?id=${encodeURIComponent(id)}`);
export const enrollCourse = (courseId, payload = {}) =>
  api.post('/enrollments.php', { course_id: courseId, ...payload });
