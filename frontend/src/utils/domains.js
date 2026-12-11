export const PUBLIC_SITE_URL = 'https://toolsbar.in';
export const CRM_PANEL_URL = 'https://toolsbarcrm.vercel.app';

export function isCrmHost() {
  if (typeof window === 'undefined') return false;
  return window.location.hostname === 'toolsbarcrm.vercel.app';
}

export function isPublicHost() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'toolsbar.in' || host === 'www.toolsbar.in';
}

export function getStorefrontHref(path = '/') {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return isCrmHost() ? `${PUBLIC_SITE_URL}${normalized}` : normalized;
}

export function getCrmHref(path = '/admin') {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return isPublicHost() ? `${CRM_PANEL_URL}${normalized}` : normalized;
}
