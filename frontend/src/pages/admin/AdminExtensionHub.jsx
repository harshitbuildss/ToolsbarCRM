import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import { Puzzle, Copy, Download, ExternalLink } from 'lucide-react';

const MANIFEST_CODE = `{
  "name": "ToolsBar",
  "description": "ToolsBar — Secure 1-click access to premium SEO, AI & Design tools connected to Toolsbar CRM.",
  "version": "2.0.0",
  "manifest_version": 3,
  "action": { "default_title": "ToolsBar Extension" },
  "background": { "service_worker": "./src/bg.js" },
  "content_scripts": [{
    "matches": ["*://*/*"],
    "js": ["./src/content.js"],
    "run_at": "document_end"
  }],
  "permissions": ["tabs", "storage", "unlimitedStorage", "activeTab", "cookies", "scripting", "browsingData", "notifications", "alarms"],
  "host_permissions": ["<all_urls>"]
}`;

export default function AdminExtensionHub() {
  const [copied, setCopied] = useState(false);

  const downloadFile = (filename, content) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout title="ToolsBar Chrome Extension" breadcrumb="Extension & Tools / Chrome Extension Hub">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>
          Manifest V3 Chrome Extension wired directly to <code>https://toolsbarcrm.vercel.app/api/client/extension</code>.
        </p>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Link to="/admin/update-panel" className="btn btn-outline btn-sm">Cookies Update Panel</Link>
          <Link to="/members-dashboard" className="btn btn-primary btn-sm"><ExternalLink size={14} /> Open Members Dashboard</Link>
        </div>
      </div>

      <div className="grid-cards-2" style={{ marginBottom: '20px' }}>
        <div className="saas-card" style={{ padding: '22px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Puzzle size={18} color="#7c3aed" /> How Extension & CRM Interlink
          </h3>
          <ol style={{ paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px', color: '#374151' }}>
            <li>Add/Update tool Cookies or LocalStorage JSON in <Link to="/admin/update-panel" style={{ color: '#7c3aed', fontWeight: 600 }}>Cookies Update Panel</Link>.</li>
            <li>Members sign in via Clerk and open <Link to="/members-dashboard" style={{ color: '#7c3aed', fontWeight: 600 }}>Members Dashboard</Link>.</li>
            <li>Extension sets <code>toolsbar="active"</code> & <code>hubskit="active"</code> on the page and listens for <code>.access_btn</code> clicks.</li>
            <li>Background worker calls <code>/api/client/extension/session/:productName</code> with the member's Bearer token, verifies active subscription, injects session, and opens the tool tab.</li>
          </ol>
        </div>

        <div className="saas-card" style={{ padding: '22px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>Install Unpacked Extension</h3>
          <ol style={{ paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px', color: '#374151', marginBottom: '16px' }}>
            <li>Open <code>chrome://extensions</code> in Chrome.</li>
            <li>Enable <strong>Developer mode</strong> (top right).</li>
            <li>Click <strong>Load unpacked</strong> and select the <code>toolsbar-cms/extension</code> folder from your repo.</li>
          </ol>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button onClick={() => downloadFile('manifest.json', MANIFEST_CODE)} className="btn btn-outline btn-sm">
              <Download size={13} /> manifest.json
            </button>
            <button onClick={() => { navigator.clipboard.writeText(MANIFEST_CODE); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="btn btn-dark btn-sm">
              <Copy size={13} /> {copied ? 'Copied!' : 'Copy Manifest'}
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
