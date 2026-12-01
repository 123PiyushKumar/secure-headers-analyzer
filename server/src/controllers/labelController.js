const Scan = require('../models/Scan');
const Label = require('../models/Label');
const { computeCohensKappa } = require('../services/kappa');

/**
 * Blind labeling queue: intentionally strips RBSA score, riskClass, and findings
 * so human labelers evaluate raw HTTP headers without bias.
 */
async function getLabelQueue(req, res, next) {
  try {
    const userLabels = await Label.find({ labelerId: req.user.id }).select('scanId').lean();
    const labeledIds = userLabels.map((l) => l.scanId);

    const scans = await Scan.find({
      status: 'done',
      _id: { $nin: labeledIds }
    })
      .populate('originId', 'category')
      .select('url headersRaw httpsRedirect consistency endpoints createdAt originId')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const sanitized = scans.map((s) => ({
      id: s._id,
      protocol: String(s.url).startsWith('https://') ? 'https' : 'http',
      category: s.originId?.category || 'corporate',
      headersRaw: s.headersRaw || {},
      httpsRedirect: s.httpsRedirect ? { status: s.httpsRedirect.status } : null,
      consistency: s.consistency,
      createdAt: s.createdAt
    }));

    return res.json({ items: sanitized });
  } catch (err) {
    return next(err);
  }
}

async function submitLabel(req, res, next) {
  try {
    const { scanId, riskClass, confidence, notes, adjudicated } = req.validatedBody;
    const scan = await Scan.findById(scanId).select('_id status');
    if (!scan || scan.status !== 'done') {
      return res.status(404).json({ error: 'Completed scan not found' });
    }

    const label = await Label.findOneAndUpdate(
      { scanId, labelerId: req.user.id },
      {
        scanId,
        labelerId: req.user.id,
        riskClass,
        confidence,
        notes,
        adjudicated: req.user.role === 'admin' ? Boolean(adjudicated) : false
      },
      { upsert: true, new: true }
    );

    return res.status(201).json({ label });
  } catch (err) {
    return next(err);
  }
}

async function getLabelStats(_req, res, next) {
  try {
    const allLabels = await Label.find().lean();
    const byScan = new Map();
    for (const l of allLabels) {
      const key = String(l.scanId);
      if (!byScan.has(key)) byScan.set(key, []);
      byScan.get(key).push(l);
    }

    const pairs = [];
    let disagreements = 0;
    let adjudicatedCount = 0;

    for (const list of byScan.values()) {
      if (list.some((l) => l.adjudicated)) adjudicatedCount += 1;
      if (list.length >= 2) {
        pairs.push([list[0].riskClass, list[1].riskClass]);
        if (list[0].riskClass !== list[1].riskClass) disagreements += 1;
      }
    }

    const kappaStats = computeCohensKappa(pairs);

    return res.json({
      totalLabels: allLabels.length,
      uniqueScansLabeled: byScan.size,
      doubleLabeledScans: pairs.length,
      disagreements,
      adjudicatedCount,
      ...kappaStats
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getLabelQueue,
  submitLabel,
  getLabelStats
};
