export const IMAGEKIT_URL_ENDPOINT = (
  import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT || ''
).replace(/\/+$/, '');

export const IMAGEKIT_PUBLIC_KEY = (
  import.meta.env.VITE_IMAGEKIT_PUBLIC_KEY || ''
).trim();

export const IMAGEKIT_AUTH_ENDPOINT = (
  import.meta.env.VITE_IMAGEKIT_AUTH_ENDPOINT || '/api/imagekit-auth'
).trim();

export const isImageKitUploadConfigured = Boolean(
  IMAGEKIT_URL_ENDPOINT &&
    IMAGEKIT_PUBLIC_KEY &&
    !IMAGEKIT_PUBLIC_KEY.startsWith('your_')
);

export function resolveImageKitUrl(urlOrPath, { type = 'image', width = 900 } = {}) {
  const raw = (urlOrPath || '').trim();
  if (!raw) return '';

  // Keep local static assets (e.g. /darshan/...) untouched
  if (raw.startsWith('/darshan/') || raw.startsWith('data:')) {
    return raw;
  }

  let resolved = raw;
  if (!/^https?:\/\//i.test(raw) && IMAGEKIT_URL_ENDPOINT) {
    const cleanPath = raw.replace(/^\/+/, '');
    resolved = `${IMAGEKIT_URL_ENDPOINT}/${cleanPath}`;
  }

  if (
    type === 'image' &&
    resolved.includes('ik.imagekit.io') &&
    !resolved.includes('tr=')
  ) {
    const sep = resolved.includes('?') ? '&' : '?';
    return `${resolved}${sep}tr=w-${width},q-80,f-auto`;
  }

  return resolved;
}

export async function uploadToImageKit(file) {
  if (!isImageKitUploadConfigured) {
    throw new Error('Add VITE_IMAGEKIT_PUBLIC_KEY and IMAGEKIT_PRIVATE_KEY to .env first.');
  }

  const authRes = await fetch(IMAGEKIT_AUTH_ENDPOINT);
  const authData = await authRes.json().catch(() => ({}));
  if (!authRes.ok) {
    throw new Error(authData.error || 'Could not sign ImageKit upload request.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('fileName', file.name);
  formData.append('publicKey', IMAGEKIT_PUBLIC_KEY);
  formData.append('signature', authData.signature);
  formData.append('expire', String(authData.expire));
  formData.append('token', authData.token);
  formData.append('folder', '/darshan');

  const uploadRes = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
    method: 'POST',
    body: formData,
  });
  const uploadData = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok || !uploadData.url) {
    throw new Error(uploadData.message || 'ImageKit upload failed.');
  }
  return uploadData.url;
}
