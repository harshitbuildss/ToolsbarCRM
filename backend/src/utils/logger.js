import ActivityLog from '../models/ActivityLog.js';

export const logActivity = async ({ userId = null, actorEmail = 'system', module = 'USER_CRM', action, details = '', ipAddress = '' }) => {
  try {
    await ActivityLog.create({
      user: userId,
      actorEmail,
      module,
      action,
      details,
      ipAddress
    });
  } catch (err) {
    console.error('Failed to write activity log:', err.message);
  }
};

export const generateInvoiceNumber = () => {
  const num = Math.floor(10000 + Math.random() * 89999);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${num}/${code}`;
};
