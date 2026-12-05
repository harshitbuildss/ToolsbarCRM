import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { hashPassword } from './utils/crypto.js';
import User from './models/User.js';
import Product from './models/Product.js';
import ProtectedResource from './models/ProtectedResource.js';
import Subscription from './models/Subscription.js';
import Order from './models/Order.js';
import Coupon from './models/Coupon.js';
import Ticket from './models/Ticket.js';
import SiteSettings from './models/SiteSettings.js';
import ActivityLog from './models/ActivityLog.js';

dotenv.config();

async function seed() {
  const ok = await connectDB();
  if (!ok) {
    console.error('Cannot seed without a valid MONGODB_URI in backend/.env');
    process.exit(1);
  }

  console.log('Seeding MongoDB for Toolsbar CMS...');

  // 1. Site Settings
  await SiteSettings.findOneAndUpdate(
    { key: 'global' },
    {
      siteName: 'Toolsbar CMS',
      supportEmail: 'connectoolsbar@gmail.com',
      defaultCurrency: 'INR',
      cronEnabled: true,
      razorpayEnabled: true,
      stripeEnabled: true
    },
    { upsert: true }
  );

  // 2. Super Admin, Admin & Sample Customers
  const adminAccounts = [
    { email: 'srivastavarishu23@gmail.com', username: 'superadmin', name: 'Rishu Srivastava (Super Admin)', pass: 'Harshit@63933', tags: ['super-admin', 'founder'] },
    { email: 'braintrix3@gmail.com', username: 'braintrix_admin', name: 'Braintrix Admin', pass: 'braintrix@63933', tags: ['admin'] }
  ];

  for (const adm of adminAccounts) {
    const exists = await User.findOne({ email: adm.email });
    if (!exists) {
      await User.create({
        email: adm.email,
        username: adm.username,
        name: adm.name,
        passwordHash: await hashPassword(adm.pass),
        role: 'ADMIN',
        status: 'ACTIVE',
        crmStage: 'VIP',
        tags: adm.tags
      });
    }
  }
  const adminEmail = adminAccounts[0].email;

  const sampleCustomers = [
    { email: 'arun@example.com', name: 'Arun Kumar', username: 'arunkumar', status: 'ACTIVE', crmStage: 'VIP', tags: ['pro-member', 'razorpay'], totalPayments: 2, lifetimeValue: 798 },
    { email: 'darshan@example.com', name: 'Darshan Ramesh', username: 'webbirth', status: 'ACTIVE', crmStage: 'ACTIVE_CUSTOMER', tags: ['seo-pack'], totalPayments: 1, lifetimeValue: 179 },
    { email: 'tushar@example.com', name: 'Tushar Chand', username: 'tushar8863', status: 'ACTIVE', crmStage: 'TRIAL', tags: ['new'], totalPayments: 1, lifetimeValue: 269 },
    { email: 'praveen@example.com', name: 'Praveen Kasimalla', username: 'praveen1', status: 'PENDING', crmStage: 'LEAD', tags: ['lead'], totalPayments: 0, lifetimeValue: 0 },
    { email: 'anubhav@example.com', name: 'Anubhav Shukla', username: 'shivesht030', status: 'EXPIRED', crmStage: 'CHURNED', tags: ['win-back'], totalPayments: 1, lifetimeValue: 269 }
  ];

  const createdCustomers = [];
  for (const c of sampleCustomers) {
    let user = await User.findOne({ email: c.email });
    if (!user) {
      user = await User.create({
        ...c,
        passwordHash: await hashPassword('User@12345'),
        role: 'CUSTOMER'
      });
    }
    createdCustomers.push(user);
  }

  // 3. Protected Resources
  const resourceDefs = [
    { title: 'Cloud Dashboard Assets', description: 'UI & UX Design Systems and templates', resourceType: 'FOLDER', category: 'Design Systems', payload: 'https://vault.toolsbar.com/folders/cloud-assets', fileSizeLabel: '2.6 GB' },
    { title: 'SEO Intelligence Portal', description: 'Keyword, backlink and rank tracking suite', resourceType: 'LINK', category: 'SEO Tools', payload: 'https://portal.toolsbar.com/seo-suite', fileSizeLabel: 'Live App' },
    { title: 'AI Writer & Prompt Vault', description: 'Unlimited AI generation studio & prompts', resourceType: 'PAGE', category: 'AI Studio', payload: 'https://portal.toolsbar.com/ai-studio', fileSizeLabel: 'Web App' },
    { title: 'Masterclass Training Videos', description: '40+ hours growth & scaling curriculum', resourceType: 'VIDEO', category: 'Education', payload: 'https://cdn.toolsbar.com/videos/masterclass', fileSizeLabel: '1.5 GB' },
    { title: 'Starter CLI & SDK Bundle', description: 'Official downloadable tools archive', resourceType: 'FILE', category: 'Downloads', payload: 'https://cdn.toolsbar.com/files/toolsbar-sdk-v2.zip', fileSizeLabel: '420 MB' }
  ];

  const resources = [];
  for (const r of resourceDefs) {
    let resDoc = await ProtectedResource.findOne({ title: r.title });
    if (!resDoc) resDoc = await ProtectedResource.create(r);
    resources.push(resDoc);
  }

  // 4. Products / Membership Tiers
  const productDefs = [
    {
      title: 'Starter SEO Pass',
      slug: 'starter-seo-pass',
      description: 'Essential SEO & keyword toolkit for solo creators.',
      category: 'SEO',
      price: 179,
      currency: 'INR',
      billingType: 'RECURRING',
      billingInterval: 'MONTH',
      features: ['SEO Intelligence Portal', 'Starter CLI & SDK Bundle', 'Email Support'],
      protectedResources: [resources[1]._id, resources[4]._id]
    },
    {
      title: 'Pro All-Access Suite',
      slug: 'pro-all-access',
      description: 'Complete access to SEO, AI Studio, and Cloud Assets.',
      category: 'All-Access',
      price: 399,
      currency: 'INR',
      billingType: 'RECURRING',
      billingInterval: 'MONTH',
      isPopular: true,
      features: ['All SEO & AI Studio Apps', 'Cloud Dashboard Assets', 'Priority Helpdesk'],
      protectedResources: [resources[0]._id, resources[1]._id, resources[2]._id, resources[4]._id]
    },
    {
      title: 'VIP Lifetime Pass',
      slug: 'vip-lifetime-pass',
      description: 'One-time payment for lifetime access to everything.',
      category: 'Lifetime',
      price: 2999,
      currency: 'INR',
      billingType: 'ONE_TIME',
      billingInterval: 'LIFETIME',
      features: ['Everything in Pro', 'Masterclass Video Vault', 'VIP Direct Support'],
      protectedResources: resources.map(r => r._id)
    }
  ];

  const products = [];
  for (const p of productDefs) {
    let prod = await Product.findOne({ slug: p.slug });
    if (!prod) prod = await Product.create(p);
    products.push(prod);
  }

  // 5. Coupons
  if (await Coupon.countDocuments() === 0) {
    await Coupon.create([
      { code: 'WELCOME20', description: '20% off first month', discountType: 'PERCENT', discountValue: 20, maxUses: 100 },
      { code: 'FLAT50', description: 'Flat 50 INR off any plan', discountType: 'FIXED', discountValue: 50, maxUses: 50 }
    ]);
  }

  // 6. Sample Subscriptions & Orders
  if (await Order.countDocuments() === 0) {
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    await Subscription.create([
      { user: createdCustomers[0]._id, product: products[1]._id, status: 'ACTIVE', currentPeriodEnd: nextMonth, gateway: 'RAZORPAY' },
      { user: createdCustomers[1]._id, product: products[0]._id, status: 'ACTIVE', currentPeriodEnd: nextMonth, gateway: 'RAZORPAY' }
    ]);

    await Order.create([
      { invoiceNumber: '12619/EVB66', user: createdCustomers[0]._id, product: products[1]._id, subtotal: 399, amount: 399, currency: 'INR', status: 'COMPLETED', paymentMethod: 'razorpay' },
      { invoiceNumber: '12614/7VHUH', user: createdCustomers[1]._id, product: products[0]._id, subtotal: 179, amount: 179, currency: 'INR', status: 'COMPLETED', paymentMethod: 'razorpay' },
      { invoiceNumber: '12612/WEYJS', user: createdCustomers[2]._id, product: products[1]._id, subtotal: 399, discountAmount: 130, amount: 269, currency: 'INR', status: 'COMPLETED', paymentMethod: 'razorpay' }
    ]);
  }

  // 7. Sample Support Tickets
  if (await Ticket.countDocuments() === 0) {
    await Ticket.create([
      {
        ticketNumber: 'TKT-1042',
        user: createdCustomers[1]._id,
        subject: 'Need invoice GST update for my Pro Pass',
        category: 'BILLING',
        priority: 'MEDIUM',
        status: 'OPEN',
        messages: [{ senderRole: 'CUSTOMER', senderName: 'Darshan Ramesh', body: 'Hi team, could you add my company GST number to invoice 12614/7VHUH?' }]
      },
      {
        ticketNumber: 'TKT-1041',
        user: createdCustomers[2]._id,
        subject: 'How to download the Starter SDK bundle?',
        category: 'ACCESS_ISSUE',
        priority: 'LOW',
        status: 'OPEN',
        messages: [{ senderRole: 'CUSTOMER', senderName: 'Tushar Chand', body: 'Where can I find the SDK zip inside my portal?' }]
      }
    ]);
  }

  await ActivityLog.create({
    actorEmail: adminEmail,
    module: 'SETTINGS',
    action: 'DATABASE_SEEDED',
    details: 'Initialized MongoDB with sample CRM users, products, resources, orders, and tickets'
  });

  console.log('✅ MongoDB Seed completed successfully!');
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
