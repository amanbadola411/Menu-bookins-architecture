const { db } = require('../config/database');

async function logAudit({ userId = null, userEmail = null, action, targetType = null, targetId = null, details = {} }) {
  try {
    const detailsString = typeof details === 'string' ? details : JSON.stringify(details);
    await db('audit_logs').insert({
      user_id: userId,
      user_email: userEmail,
      action,
      target_type: targetType,
      target_id: String(targetId || ''),
      details: detailsString,
      created_at: new Date()
    });
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
}

module.exports = { logAudit };
