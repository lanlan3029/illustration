import { DEFAULT_API_ORIGIN } from '@/utils/createCharacterTask';
const root =
  (process.env.VUE_APP_API_BASE_URL || DEFAULT_API_ORIGIN).replace(/\/$/, '') + '/scene-assets';
async function request(path, method = 'GET', body) {
  const token = localStorage.getItem('token');
  if (!token) throw Error('请先登录');
  const r = await fetch(root + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + token,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (r.ok && r.headers.get('content-type')?.startsWith('image/')) return r.blob();
  const data = await r.json();
  if (!r.ok || data.error || (data.code && Number(data.code) !== 0))
    throw Error(data.error || '场景库访问失败，请检查登录状态');
  return data;
}
export async function listScenes(page = 1, q = '') {
  const result = await request('/?page=' + page + '&q=' + encodeURIComponent(q));
  if (!Array.isArray(result.items)) throw Error('无法读取场景列表');
  return result;
}
export async function sceneFile(item) {
  const blob = await request('/' + item._id + '/image');
  if (!(blob instanceof Blob)) throw Error('场景图片读取失败');
  return new File([blob], item.name + '.webp', { type: 'image/webp' });
}
export async function saveScene(file, name, tags = []) {
  if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type) || file.size > 11 * 1024 * 1024)
    throw Error('请选择 11 MB 以内的 PNG、JPEG 或 WebP');
  const image = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(Error('文件读取失败'));
    reader.readAsDataURL(file);
  });
  return request('/', 'POST', { name, tags, image });
}
export const updateScene = (id, name, tags) => request('/' + id, 'PUT', { name, tags });
export const removeScene = (id) => request('/' + id, 'DELETE');
