import { useEffect } from 'react';

export function setPageMeta(title, badge = 'T', color = '#7c3aed') {
  document.title = `${title} | ToolsBar`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="16" fill="${color}"/>
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="34">${badge}</text>
  </svg>`;

  const href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  let link = document.querySelector("link[rel~='icon']");
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = href;
}

export function PageMeta({ title, badge = 'T', color = '#7c3aed', children }) {
  useEffect(() => {
    setPageMeta(title, badge, color);
  }, [title, badge, color]);

  return children;
}
