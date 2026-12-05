import React from 'react';
import { Link } from 'react-router-dom';
import { Download, Puzzle, ArrowLeft, Mail } from 'lucide-react';
import { downloadToolsbarExtensionZip } from '../utils/extensionBundle';

export default function ExtensionDownloadPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #130e24 0%, #2e1065 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div className="saas-card" style={{ maxWidth: '580px', width: '100%', padding: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <span className="pill pill-purple"><Puzzle size={12} /> Official ToolsBar Extension v2.1</span>
          <Link to="/members-dashboard" className="btn btn-outline btn-sm"><ArrowLeft size={13} /> Dashboard</Link>
        </div>

        <h1 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '8px' }}>Install ToolsBar Chrome Extension</h1>
        <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '20px' }}>
          Built exclusively for <strong>ToolsBar</strong>. Automatically unlocks your subscribed tools with 1 click.
        </p>

        <ol style={{ paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px', color: '#374151', marginBottom: '22px' }}>
          <li>Click <strong>Download ToolsBar Extension (.zip)</strong> below and extract the folder.</li>
          <li>Open <code>chrome://extensions</code> in Google Chrome and enable <strong>Developer mode</strong>.</li>
          <li>Click <strong>Load unpacked</strong> and select the extracted folder.</li>
          <li>Return to <Link to="/members-dashboard" style={{ color: '#7c3aed', fontWeight: 600 }}>Members Dashboard</Link> or your tool page — it will automatically switch to <strong>Access Now</strong>.</li>
        </ol>

        <button onClick={downloadToolsbarExtensionZip} className="btn btn-primary" style={{ width: '100%', padding: '12px', fontSize: '15px' }}>
          <Download size={16} /> Download ToolsBar Extension (.zip)
        </button>

        <div style={{ marginTop: '18px', textAlign: 'center', fontSize: '12.5px', color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
          <Mail size={13} /> Need help? Contact <a href="mailto:connectoolsbar@gmail.com" style={{ color: '#7c3aed', fontWeight: 600 }}>connectoolsbar@gmail.com</a>
        </div>
      </div>
    </div>
  );
}
