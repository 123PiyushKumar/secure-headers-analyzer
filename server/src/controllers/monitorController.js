const { z } = require('zod');
const Monitor = require('../models/Monitor');
const Origin = require('../models/Origin');
const Scan = require('../models/Scan');
const { enqueueScanJob } = require('../queue/scanQueue');
const { urlStringSchema } = require('../utils/validators');
const { recordAudit } = require('../middleware/audit');

const RISK_ORDER = ['low', 'moderate', 'high', 'critical'];

const createMonitorSchema = z.object({
  url: urlStringSchema,
  label: z.string().trim().max(120).optional().default(''),
  frequency: z.enum(['daily', 'weekly']).default('daily'),
  alertEmail: z.string().trim().email().optional().or(z.literal('')).default(''),
  authorized: z.literal(true, {
    errorMap: () => ({ message: 'You must confirm authorization to monitor this site' })
  })
});

const updateMonitorSchema = z.object({
  active: z.boolean().optional(),
  frequency: z.enum(['daily', 'weekly']).optional(),
  label: z.string().trim().max(120).optional(),
  alertEmail: z.string().trim().email().optional().or(z.literal(''))
});

function computeRegression(previousScore, previousRiskClass, newScore, newRiskClass) {
  if (typeof previousScore !== 'number' || typeof newScore !== 'number') {
    return {
      detected: false,
      reason: '',
      scoreDelta: 0,
      previousScore: previousScore ?? null,
      previousRiskClass: previousRiskClass ?? null,
      detectedAt: null
    };
  }

  const scoreDelta = newScore - previousScore;
  const droppedTenOrMore = previousScore - newScore >= 10;
  const prevIdx = RISK_ORDER.indexOf(previousRiskClass);
  const nextIdx = RISK_ORDER.indexOf(newRiskClass);
  const riskWorsened = prevIdx !== -1 && nextIdx !== -1 && nextIdx > prevIdx;

  const reasons = [];
  if (droppedTenOrMore) {
    reasons.push(`Score dropped by ${previousScore - newScore} points (${previousScore} -> ${newScore}).`);
  }
  if (riskWorsened) {
    reasons.push(`Risk class worsened (${previousRiskClass} -> ${newRiskClass}).`);
  }

  const detected = droppedTenOrMore || riskWorsened;
  return {
    detected,
    reason: reasons.join(' '),
    scoreDelta,
    previousScore,
    previousRiskClass,
    detectedAt: detected ? new Date() : null
  };
}

async function listMonitors(req, res, next) {
  try {
    const items = await Monitor.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
    return res.json({ items: items.map((m) => ({ ...m, id: m._id })) });
  } catch (err) {
    return next(err);
  }
}

async function createMonitor(req, res, next) {
  try {
    const parsed = createMonitorSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))
      });
    }

    const monitor = await Monitor.create({
      userId: req.user.id,
      ...parsed.data
    });

    await recordAudit({
      userId: req.user.id,
      action: 'MONITOR_CREATE',
      target: monitor.url,
      ip: req.ip
    });

    return res.status(201).json({ monitor: { ...monitor.toObject(), id: monitor._id } });
  } catch (err) {
    return next(err);
  }
}

async function updateMonitor(req, res, next) {
  try {
    const parsed = updateMonitorSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid monitor update payload' });
    }

    const monitor = await Monitor.findOne({ _id: req.params.id, userId: req.user.id });
    if (!monitor) return res.status(404).json({ error: 'Monitor not found' });

    if (typeof parsed.data.active === 'boolean') monitor.active = parsed.data.active;
    if (parsed.data.frequency) monitor.frequency = parsed.data.frequency;
    if (typeof parsed.data.label === 'string') monitor.label = parsed.data.label;
    if (typeof parsed.data.alertEmail === 'string') monitor.alertEmail = parsed.data.alertEmail;

    await monitor.save();
    return res.json({ monitor: { ...monitor.toObject(), id: monitor._id } });
  } catch (err) {
    return next(err);
  }
}

async function deleteMonitor(req, res, next) {
  try {
    const deleted = await Monitor.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!deleted) return res.status(404).json({ error: 'Monitor not found' });
    return res.json({ deleted: true, id: deleted._id });
  } catch (err) {
    return next(err);
  }
}

async function runMonitorNow(req, res, next) {
  try {
    const monitor = await Monitor.findOne({ _id: req.params.id, userId: req.user.id });
    if (!monitor) return res.status(404).json({ error: 'Monitor not found' });

    const parsedUrl = new URL(monitor.url);
    const hostname = parsedUrl.hostname.toLowerCase();

    let origin = await Origin.findOne({ hostname });
    if (!origin) {
      origin = await Origin.create({
        url: parsedUrl.origin,
        hostname,
        category: 'corporate',
        authorizationBasis: 'monitor_user_confirmed',
        addedBy: req.user.id
      });
    }

    if (origin.optOut) {
      return res.status(403).json({ error: 'This domain has opted out of HeaderGuard scanning.' });
    }

    const scan = await Scan.create({
      originId: origin._id,
      url: parsedUrl.toString(),
      requestedBy: req.user.id,
      monitorId: monitor._id,
      status: 'queued',
      progressStep: 'queued',
      authorized: true
    });

    monitor.lastScanId = scan._id;
    await monitor.save();

    await enqueueScanJob(scan._id);
    await recordAudit({
      userId: req.user.id,
      action: 'MONITOR_RUN_NOW',
      target: monitor.url,
      ip: req.ip,
      meta: { monitorId: monitor._id, scanId: scan._id }
    });

    return res.status(202).json({
      scanId: scan._id,
      monitor: { ...monitor.toObject(), id: monitor._id }
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Worker hook: updates monitor lastScore, lastRiskClass, lastError, and regression
 * after a scan finishes and saves.
 */
async function finishMonitorRun(scan) {
  if (!scan) return;
  try {
    const query = scan.monitorId
      ? { $or: [{ _id: scan.monitorId }, { lastScanId: scan._id }] }
      : { lastScanId: scan._id };

    const monitors = await Monitor.find(query);
    if (!monitors || monitors.length === 0) return;

    for (const monitor of monitors) {
      monitor.lastScanId = scan._id;
      monitor.lastCheckedAt = new Date();

      if (scan.status === 'failed') {
        monitor.lastError = scan.error || 'Scan failed';
      } else if (scan.status === 'done') {
        monitor.lastError = null;
        monitor.regression = computeRegression(
          monitor.lastScore,
          monitor.lastRiskClass,
          scan.score,
          scan.riskClass
        );
        monitor.lastScore = scan.score;
        monitor.lastRiskClass = scan.riskClass;
      }

      await monitor.save();
    }
  } catch {
    // Non-blocking worker hook
  }
}

module.exports = {
  computeRegression,
  listMonitors,
  createMonitor,
  updateMonitor,
  deleteMonitor,
  runMonitorNow,
  finishMonitorRun
};
