const AuditLog = require('../models/AuditLog');

async function recordAudit({ userId = null, action, target = '', ip = '', meta = {} }) {
  try {
    await AuditLog.create({ userId, action, target, ip, meta });
  } catch {
    // Non-blocking audit logging
  }
}

module.exports = { recordAudit };
