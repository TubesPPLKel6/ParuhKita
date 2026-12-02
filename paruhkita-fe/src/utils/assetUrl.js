import { API_BASE_URL } from '../api/axios';

const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export function resolveStorageUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('/storage/')) return `${API_ORIGIN}${path}`;
  return `${API_ORIGIN}/${path.replace(/^\/+/, '')}`;
}

export default resolveStorageUrl;
