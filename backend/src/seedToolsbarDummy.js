import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import Product from './models/Product.js';
import ProtectedResource from './models/ProtectedResource.js';
import ToolSession from './models/ToolSession.js';

dotenv.config();

const makeToolsbarHtml = (title, key) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ToolsBar - ${title}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0;font-family:'Segoe UI',system-ui,sans-serif}
    body{min-height:100vh;background:#070709;color:#f4f4f5;display:flex;align-items:center;justify-content:center;padding:24px}
    .card{max-width:720px;width:100%;background:#111116;border:1px solid #27272a;border-radius:18px;padding:36px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.4)}
    h1{font-size:28px;font-weight:800;margin-bottom:10px}
    p{color:#a1a1aa;font-size:15px;margin-bottom:24px}
    .access_btn{background:linear-gradient(135deg,#7c3aed,#6366f1);color:#fff;border:none;border-radius:12px;padding:15px 36px;font-size:16px;font-weight:700;cursor:pointer;text-transform:uppercase;transition:transform .2s}
    .access_btn:hover:not(:disabled){transform:scale(1.04)}
    .access_btn.loading{opacity:.7;cursor:wait}
    .access_btn.completed{background:linear-gradient(135deg,#10b981,#059669)}
    .access_btn.failed{background:#ef4444}
    .steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;text-align:left;margin:20px 0}
    .step{background:#18181f;border:1px solid #27272a;padding:14px;border-radius:12px;font-size:13px}
    .dl{display:inline-block;margin-top:14px;background:#7c3aed;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:700}
  </style>
</head>
<body>
  <div id="ext-notice" class="card" style="display:none">
    <h1>Install ToolsBar Extension</h1>
    <p>Install the official ToolsBar Chrome Extension to launch <strong>${title}</strong>.</p>
    <div class="steps">
      <div class="step"><strong>1. Download</strong><br/>Get the ToolsBar Extension ZIP from your dashboard.</div>
      <div class="step"><strong>2. Developer Mode</strong><br/>Enable Developer Mode in chrome://extensions.</div>
      <div class="step"><strong>3. Load Unpacked</strong><br/>Extract and load the ToolsBar extension folder.</div>
    </div>
    <a class="dl" href="/admin/extension" target="_top">Download ToolsBar Extension</a>
  </div>
  <div id="ext-active" class="card" style="display:none">
    <h1>${title}</h1>
    <p>ToolsBar Extension is active. Click below to launch your session.</p>
    <button class="access_btn" data-productname="${key}" data-db="gbs">Access Now</button>
  </div>
  <script>
    function checkExt(){
      var ok = document.body.getAttribute('toolsbar') === 'active';
      document.getElementById('ext-notice').style.display = ok ? 'none' : 'block';
      document.getElementById('ext-active').style.display = ok ? 'block' : 'none';
      return ok;
    }
    if(!checkExt()){
      var id = setInterval(function(){ if(checkExt()) clearInterval(id); }, 100);
    }
  </script>
</body>
</html>`;

async function run() {
  const ok = await connectDB();
  if (!ok) process.exit(1);

  const products = await Product.find({ isActive: true });
  const productIds = products.map(p => p._id);

  const dummyTools = [
    {
      title: 'ChatGPT Pro',
      slug: 'chatgpt-pro',
      key: 'CHATGPT_PRO',
      category: 'AI',
      redirectUrl: 'https://chatgpt.com/',
      dataType: 'Cookies',
      sessionData: JSON.stringify([{ name: 'toolsbar_demo_session', value: 'demo_chatgpt_token', path: '/' }])
    },
    {
      title: 'UberSuggest',
      slug: 'ubersuggest',
      key: 'UBERSUGGEST',
      category: 'SEO',
      redirectUrl: 'https://app.neilpatel.com/',
      dataType: 'Cookies',
      sessionData: JSON.stringify([{ name: 'toolsbar_demo_session', value: 'demo_ubersuggest_token', path: '/' }])
    },
    {
      title: 'Canva Pro',
      slug: 'canva-pro',
      key: 'CANVA_PRO',
      category: 'Design',
      redirectUrl: 'https://www.canva.com/',
      dataType: 'Cookies',
      sessionData: JSON.stringify([{ name: 'toolsbar_demo_session', value: 'demo_canva_token', path: '/' }])
    },
    {
      title: 'Midjourney',
      slug: 'midjourney',
      key: 'MIDJOURNEY',
      category: 'AI',
      redirectUrl: 'https://www.midjourney.com/',
      dataType: 'Cookies',
      sessionData: JSON.stringify([{ name: 'toolsbar_demo_session', value: 'demo_midjourney_token', path: '/' }])
    }
  ];

  for (const t of dummyTools) {
    // 1. Upsert ProtectedResource (PAGE)
    let page = await ProtectedResource.findOne({ slug: t.slug });
    const html = makeToolsbarHtml(t.title, t.key);
    if (!page) {
      page = await ProtectedResource.create({
        title: t.title,
        slug: t.slug,
        description: `ToolsBar 1-click access page for ${t.title}`,
        resourceType: 'PAGE',
        category: t.category,
        payload: html,
        displayInsideLayout: true,
        template: 'full-html',
        hideFromDashboard: false
      });
    } else {
      page.payload = html;
      page.category = t.category;
      await page.save();
    }

    // Link page to all active products if not already linked
    await Product.updateMany(
      { _id: { $in: productIds } },
      { $addToSet: { protectedResources: page._id } }
    );

    // 2. Upsert ToolSession in Update Panel
    let session = await ToolSession.findOne({ productName: t.key });
    if (!session) {
      await ToolSession.create({
        productName: t.key,
        displayName: t.title,
        category: t.category,
        redirectUrl: t.redirectUrl,
        dataType: t.dataType,
        sessionData: t.sessionData,
        linkedProducts: productIds,
        lastUpdatedBy: 'system-seed'
      });
    }
  }

  console.log('✅ Seeded ToolsBar-only dummy Product Pages & Update Panel sessions!');
  process.exit(0);
}

run().catch(e => {
  console.error(e);
  process.exit(1);
});
