import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import { Puzzle, Copy, Download, ExternalLink } from 'lucide-react';
import { MANIFEST_CODE, downloadToolsbarExtensionZip } from '../../utils/extensionBundle';

export default function AdminExtensionHub() {
  const [copied, setCopied] = useState(false);

  return (
    <AdminLayout title="ToolsBar Chrome Extension (v2.1)" breadcrumb="Extension & Tools / Chrome Extension Hub">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>
          Official Manifest V3 Extension exclusively for <code>toolsbarcrm.vercel.app</code> (with <code>all_frames</code> + <code>match_about_blank</code> support for Product Pages).
        </p>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link to="/admin/update-panel" className="btn btn-outline btn-sm">Cookies Update Panel</Link>
          <Link to="/members-dashboard" className="btn btn-primary btn-sm"><ExternalLink size={14} /> Open Members Dashboard</Link>
        </div>
      </div>

      <div className="grid-cards-2" style={{ marginBottom: '20px' }}>
        <div className="saas-card" style={{ padding: '22px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Puzzle size={18} color="#7c3aed" /> How Extension & CRM Work Together
          </h3>
          <ol style={{ paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px', color: '#374151' }}>
            <li>Configure tool Cookies/LocalStorage in <Link to="/admin/update-panel" style={{ color: '#7c3aed', fontWeight: 600 }}>Cookies Update Panel</Link>.</li>
            <li>Extension activates automatically on <code>toolsbarcrm.vercel.app</code> (including inside full-viewport Product Pages <code>/p/:slug</code>).</li>
            <li>Clicking any <code>.access_btn</code> sends the member's Clerk token to <code>/api/client/extension/session/:productName</code>.</li>
            <li>The extension injects the session and opens the tool tab immediately.</li>
          </ol>
        </div>

        <div className="saas-card" style={{ padding: '22px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>Download & Install in Chrome</h3>
          <ol style={{ paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px', color: '#374151', marginBottom: '16px' }}>
            <li>Click <strong>Download ToolsBar Extension (.zip)</strong> below and extract it.</li>
            <li>Open <code>chrome://extensions</code> and enable <strong>Developer mode</strong>.</li>
            <li>Remove any older version, click <strong>Load unpacked</strong>, and select the extracted folder.</li>
          </ol>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button onClick={downloadToolsbarExtensionZip} className="btn btn-primary btn-sm">
              <Download size={13} /> Download ToolsBar Extension (.zip)
            </button>
            <button onClick={() => { navigator.clipboard.writeText(MANIFEST_CODE); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="btn btn-outline btn-sm">
              <Copy size={13} /> {copied ? 'Copied!' : 'Copy Manifest'}
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
