const { parse } = require('csv-parse/sync');
const Batch = require('../models/Batch');
const Origin = require('../models/Origin');
const Scan = require('../models/Scan');
const { enqueueScanJob } = require('../queue/scanQueue');
const { urlStringSchema } = require('../utils/validators');
const { recordAudit } = require('../middleware/audit');

const ALLOWED_CATEGORIES = ['education', 'ecommerce', 'government', 'healthcare', 'corporate'];

async function createBatch(req, res, next) {
  try {
    let rows = [];
    const defaultCategory = ALLOWED_CATEGORIES.includes(req.body.category)
      ? req.body.category
      : 'corporate';

    if (req.file) {
      const csvText = req.file.buffer.toString('utf8');
      rows = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
        trim: true
      });
    } else if (Array.isArray(req.body.urls)) {
      rows = req.body.urls.map((u) => (typeof u === 'string' ? { url: u } : u));
    } else {
      return res.status(400).json({ error: 'Provide a CSV file or urls array' });
    }

    const validEntries = [];
    for (const row of rows) {
      const rawUrl = row.url || row.URL || row.origin || Object.values(row)[0];
      const check = urlStringSchema.safeParse(rawUrl);
      if (!check.success) continue;
      const cat = ALLOWED_CATEGORIES.includes(row.category) ? row.category : defaultCategory;
      validEntries.push({ url: check.data, category: cat });
    }

    if (validEntries.length === 0) {
      return res.status(400).json({ error: 'No valid http/https URLs found in CSV' });
    }

    const batch = await Batch.create({
      name: req.body.name || `Batch (${validEntries.length} origins)`,
      category: defaultCategory,
      createdBy: req.user.id,
      totalCount: validEntries.length,
      status: 'running'
    });

    let queuedCount = 0;
    for (const entry of validEntries) {
      const parsed = new URL(entry.url);
      const hostname = parsed.hostname.toLowerCase();

      let origin = await Origin.findOne({ hostname });
      if (!origin) {
        origin = await Origin.create({
          url: parsed.origin,
          hostname,
          category: entry.category,
          authorizationBasis: 'batch_research_authorized',
          addedBy: req.user.id
        });
      }
      if (origin.optOut) continue;

      const scan = await Scan.create({
        originId: origin._id,
        url: parsed.toString(),
        requestedBy: req.user.id,
        batchId: batch._id,
        status: 'queued',
        progressStep: 'queued',
        authorized: true,
        requestedPaths: ['/', '/login', '/about']
      });
      await enqueueScanJob(scan._id);
      queuedCount += 1;
    }

    if (queuedCount === 0) {
      batch.status = 'done';
      await batch.save();
    }

    await recordAudit({
      userId: req.user.id,
      action: 'BATCH_CREATE',
      target: String(batch._id),
      ip: req.ip,
      meta: { total: validEntries.length, queued: queuedCount }
    });

    return res.status(202).json({
      batchId: batch._id,
      totalCount: validEntries.length,
      queuedCount,
      status: batch.status
    });
  } catch (err) {
    return next(err);
  }
}

async function listBatches(_req, res, next) {
  try {
    const batches = await Batch.find().sort({ createdAt: -1 }).limit(25).lean();
    return res.json({ items: batches.map((b) => ({ ...b, id: b._id })) });
  } catch (err) {
    return next(err);
  }
}

async function getBatchStats(req, res, next) {
  try {
    const batch = await Batch.findById(req.params.id).lean();
    if (!batch) return res.status(404).json({ error: 'Batch not found' });

    const scans = await Scan.find({ batchId: batch._id })
      .populate('originId', 'hostname category')
      .select('url status score riskIndex riskClass headerScores findings createdAt originId')
      .lean();

    const statusCounts = { queued: 0, running: 0, done: 0, failed: 0 };
    const riskDistribution = { low: 0, moderate: 0, high: 0, critical: 0 };
    const headerAdoption = {
      csp: 0,
      hsts: 0,
      xfo: 0,
      xcto: 0,
      referrer: 0,
      permissions: 0,
      coop: 0,
      corp: 0
    };
    const findingCounts = {};

    let doneCount = 0;
    for (const s of scans) {
      statusCounts[s.status] = (statusCounts[s.status] || 0) + 1;
      if (s.status === 'done') {
        doneCount += 1;
        if (s.riskClass) riskDistribution[s.riskClass] += 1;
        for (const k of Object.keys(headerAdoption)) {
          if (s.headerScores && s.headerScores[k] > 0) headerAdoption[k] += 1;
        }
        for (const f of s.findings || []) {
          findingCounts[f.id] = (findingCounts[f.id] || 0) + 1;
        }
      }
    }

    const topMisconfigurations = Object.entries(findingCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id, count]) => ({ id, count }));

    return res.json({
      batch: { ...batch, id: batch._id },
      progress: {
        total: scans.length,
        completed: statusCounts.done + statusCounts.failed,
        ...statusCounts
      },
      summary: {
        doneCount,
        riskDistribution,
        headerAdoption,
        topMisconfigurations
      },
      scans: scans.map((s) => ({
        id: s._id,
        url: s.url,
        category: s.originId?.category,
        status: s.status,
        score: s.score,
        riskClass: s.riskClass
      }))
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createBatch,
  listBatches,
  getBatchStats
};
