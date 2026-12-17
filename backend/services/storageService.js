const BUCKET = 'menu-images';

function getConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url && !key) return null;
  if (!url || !key) {
    throw new Error('Set both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to enable Supabase Storage.');
  }
  return { url, key };
}

function isConfigured() {
  return Boolean(getConfig());
}

function validateConfiguration() {
  if (!getConfig()) {
    throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the deployment environment.');
  }
}

async function uploadImage(filename, content, contentType) {
  const config = getConfig();
  if (!config) throw new Error('Supabase Storage is not configured.');
  const { url, key } = config;
  const response = await fetch(`${url}/storage/v1/object/${BUCKET}/${filename}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      apikey: key,
      'Content-Type': contentType,
      'x-upsert': 'false'
    },
    body: content
  });
  if (!response.ok) throw new Error(`Supabase image upload failed (${response.status}).`);
  return `${url}/storage/v1/object/public/${BUCKET}/${filename}`;
}

async function deleteImage(filename) {
  const config = getConfig();
  if (!config) throw new Error('Supabase Storage is not configured.');
  const { url, key } = config;
  const response = await fetch(`${url}/storage/v1/object/${BUCKET}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${key}`,
      apikey: key,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ prefixes: [filename] })
  });
  if (!response.ok) throw new Error(`Supabase image deletion failed (${response.status}).`);
}

module.exports = { isConfigured, validateConfiguration, uploadImage, deleteImage };
