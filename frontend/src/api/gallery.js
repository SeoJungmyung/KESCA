import { api, BASE_URL } from './client';

export const getGallery = () => api.get('/gallery.php');
export const getMyGallery = () => api.get('/gallery.php?mine=1');
export const getAdminGallery = () => api.get('/gallery.php?all=1');
export const uploadGalleryImage = (formData) => api.post('/gallery.php', formData);
export const updateGalleryImage = (payload) => api.put('/gallery.php', payload);
export const deleteGalleryImage = (id) =>
  api.delete(`/gallery.php?id=${encodeURIComponent(id)}`);

export const getGalleryImageUrl = (imagePath) => {
  if (!imagePath) return '';
  if (/^https?:\/\//i.test(imagePath) || imagePath.startsWith('data:')) {
    return imagePath;
  }
  const clean = imagePath.replace(/^\/+/, '');
  return `${BASE_URL}/${clean}`;
};
