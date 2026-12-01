const Origin = require('../models/Origin');
const Scan = require('../models/Scan');
const Prediction = require('../models/Prediction');
const { enqueueScanJob } = require('../queue/scanQueue');
const { buildScanPdfBuffer } = require('../services/pdfReport');
const { buildFixAll } = require('../engine/remediation/fixAll');
const { recordAudit } = require('../middleware/audit');

function canAccessScan(scan, user) {
  if (!scan) return false;
  if (!scan.requestedBy) return true; // Guest scan accessible via scanId link
  if (!user) return false;
  return user.role === 'admin' || String(scan.requestedBy) === String(user.id);
}

async function createScan(req, res, next) {
  try {
    const { url, authorized, endpoints, applicability, hasLoginForm, category } = req.validatedBody;
    const parsedUrl = new URL(url);
    const hostname = parsedUrl.hostname.toLowerCase();

    let origin = await Origin.findOne({ hostname });
    if (!origin) {
      origin = await Origin.create({
        url: parsedUrl.origin,
        hostname,
        category: category || 'corporate',
        authorizationBasis: 'user_confirmed',
        addedBy: req.user ? req.user.id : null
      });
    }

    if (origin.optOut) {
      return res.status(403).json({ error: 'This domain has opted out of HeaderGuard scanning.' });
    }

    const scan = await Scan.create({
      originId: origin._id,
      url: parsedUrl.toString(),
      requestedBy: req.user ? req.user.id : null,
      status: 'queued',
      progressStep: 'queued',
      authorized,
      requestedPaths: endpoints && endpoints.length > 0 ? endpoints : ['/'],
      applicability: {
        coop: applicability?.coop !== false,
        corp: applicability?.corp !== false
      },
      hasLoginForm: Boolean(hasLoginForm)
    });

    await enqueueScanJob(scan._id);
    await recordAudit({
      userId: req.user ? req.user.id : null,
      action: 'SCAN_CREATE',
      target: parsedUrl.toString(),
      ip: req.ip,
      meta: { scanId: scan._id, authorized }
    });

    return res.status(202).json({
      scanId: scan._id,
      id: scan._id,
      status: scan.status,
      progressStep: scan.progressStep
    });
  } catch (err) {
    return next(err);
  }
}

async function getScanById(req, res, next) {
  try {
    const scan = await Scan.findById(req.params.id).populate('originId', 'hostname category');
    if (!scan) {
      return res.status(404).json({ error: 'Scan not found' });
    }
    if (!canAccessScan(scan, req.user)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const predictions = await Prediction.find({ scanId: scan._id }).lean();

    return res.json({
      id: scan._id,
      status: scan.status,
      progressStep: scan.progressStep,
      error: scan.error,
      url: scan.url,
      origin: scan.originId,
      score: scan.score,
      riskIndex: scan.riskIndex,
      riskClass: scan.riskClass,
      overrideReasons: scan.overrideReasons,
      headers: scan.headersRaw,
      parsed: scan.parsed,
      headerScores: scan.headerScores,
      findings: scan.findings,
      consistency: scan.consistency,
      endpoints: scan.endpoints,
      redirectChain: scan.redirectChain,
      httpsRedirect: scan.httpsRedirect,
      applicability: scan.applicability,
      hasLoginForm: scan.hasLoginForm,
      scannerVersion: scan.scannerVersion,
      rulesVersion: scan.rulesVersion,
      predictions,
      createdAt: scan.createdAt
    });
  } catch (err) {
    return next(err);
  }
}

async function listScans(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
    const { origin, riskClass, dateFrom, dateTo } = req.query;

    const filter = {};
    if (req.user.role !== 'admin') {
      filter.requestedBy = req.user.id;
    }
    if (riskClass && ['low', 'moderate', 'high', 'critical'].includes(riskClass)) {
      filter.riskClass = riskClass;
    }
    if (origin) {
      filter.url = { $regex: String(origin).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    const [items, total] = await Promise.all([
      Scan.find(filter)
        .select('url status score riskIndex riskClass consistency createdAt rulesVersion')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Scan.countDocuments(filter)
    ]);

    return res.json({
      items: items.map((s) => ({ ...s, id: s._id })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    return next(err);
  }
}

async function listRecentPublicScans(req, res, next) {
  try {
    const filter = req.user ? { requestedBy: req.user.id, status: 'done' } : { requestedBy: null, status: 'done' };
    const items = await Scan.find(filter)
      .select('url score riskIndex riskClass createdAt')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();
    return res.json({ items: items.map((s) => ({ ...s, id: s._id })) });
  } catch (err) {
    return next(err);
  }
}

async function compareScans(req, res, next) {
  try {
    const { a, b } = req.query;
    if (!a || !b) {
      return res.status(400).json({ error: 'Query parameters a and b scan IDs are required' });
    }

    const [scanA, scanB] = await Promise.all([Scan.findById(a).lean(), Scan.findById(b).lean()]);
    if (!scanA || !scanB) {
      return res.status(404).json({ error: 'One or both scans were not found' });
    }
    if (!canAccessScan(scanA, req.user) || !canAccessScan(scanB, req.user)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const headersA = scanA.headersRaw || {};
    const headersB = scanB.headersRaw || {};
    const keys = new Set([...Object.keys(headersA), ...Object.keys(headersB)]);

    const added = [];
    const removed = [];
    const changed = [];

    for (const k of keys) {
      const inA = Object.prototype.hasOwnProperty.call(headersA, k);
      const inB = Object.prototype.hasOwnProperty.call(headersB, k);
      if (!inA && inB) {
        added.push({ header: k, value: headersB[k] });
      } else if (inA && !inB) {
        removed.push({ header: k, value: headersA[k] });
      } else if (headersA[k] !== headersB[k]) {
        changed.push({ header: k, before: headersA[k], after: headersB[k] });
      }
    }

    const scoreDelta = (scanB.score ?? 0) - (scanA.score ?? 0);

    return res.json({
      scanA: {
        id: scanA._id,
        url: scanA.url,
        score: scanA.score,
        riskIndex: scanA.riskIndex,
        riskClass: scanA.riskClass,
        headerScores: scanA.headerScores,
        createdAt: scanA.createdAt
      },
      scanB: {
        id: scanB._id,
        url: scanB.url,
        score: scanB.score,
        riskIndex: scanB.riskIndex,
        riskClass: scanB.riskClass,
        headerScores: scanB.headerScores,
        createdAt: scanB.createdAt
      },
      scoreDelta,
      diff: { added, removed, changed }
    });
  } catch (err) {
    return next(err);
  }
}

async function downloadScanPdf(req, res, next) {
  try {
    const scan = await Scan.findById(req.params.id).lean();
    if (!scan) return res.status(404).json({ error: 'Scan not found' });
    if (!canAccessScan(scan, req.user)) return res.status(403).json({ error: 'Access denied' });

    const buffer = await buildScanPdfBuffer(scan);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="headerguard-${scan._id}.pdf"`);
    return res.send(buffer);
  } catch (err) {
    return next(err);
  }
}

async function downloadScanJson(req, res, next) {
  try {
    const scan = await Scan.findById(req.params.id).lean();
    if (!scan) return res.status(404).json({ error: 'Scan not found' });
    if (!canAccessScan(scan, req.user)) return res.status(403).json({ error: 'Access denied' });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="headerguard-${scan._id}.json"`);
    return res.send(
      JSON.stringify(
        {
          disclaimer:
            'Header score reflects HTTP response header configuration only and is not a full security test.',
          id: scan._id,
          url: scan.url,
          score: scan.score,
          riskIndex: scan.riskIndex,
          riskClass: scan.riskClass,
          headerScores: scan.headerScores,
          headers: scan.headersRaw,
          parsedCsp: scan.parsed?.csp || null,
          findings: scan.findings,
          consistency: scan.consistency,
          rulesVersion: scan.rulesVersion,
          createdAt: scan.createdAt
        },
        null,
        2
      )
    );
  } catch (err) {
    return next(err);
  }
}

async function downloadFixAll(req, res, next) {
  try {
    const scan = await Scan.findById(req.params.id).lean();
    if (!scan) return res.status(404).json({ error: 'Scan not found' });
    if (!canAccessScan(scan, req.user)) return res.status(403).json({ error: 'Access denied' });
    return res.json(buildFixAll(scan.findings));
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createScan,
  getScanById,
  listScans,
  listRecentPublicScans,
  compareScans,
  downloadScanPdf,
  downloadScanJson,
  downloadFixAll
};
