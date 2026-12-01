const Scan = require('../models/Scan');
const Label = require('../models/Label');
const { anonymizeHostname } = require('../utils/anonymize');

async function exportDataset(_req, res, next) {
  try {
    const labels = await Label.find().lean();
    const labelByScan = new Map();
    for (const l of labels) {
      const k = String(l.scanId);
      if (!labelByScan.has(k) || l.adjudicated) {
        labelByScan.set(k, l);
      }
    }

    const scans = await Scan.find({
      _id: { $in: [...labelByScan.keys()] },
      status: 'done'
    })
      .populate('originId', 'hostname category')
      .select('originId features createdAt')
      .lean();

    if (scans.length === 0) {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="headerguard-dataset.csv"');
      return res.send('origin_hash,category,label,confidence,adjudicated\n');
    }

    const featureKeys = Object.keys(scans[0].features || {}).filter((k) => k !== 'schemaVersion');
    const headers = ['origin_hash', 'category', 'schema_version', ...featureKeys, 'label', 'confidence', 'adjudicated'];
    const lines = [headers.join(',')];

    for (const s of scans) {
      const lbl = labelByScan.get(String(s._id));
      const f = s.features || {};
      const originHash = anonymizeHostname(s.originId?.hostname || String(s.originId));
      const row = [
        originHash,
        s.originId?.category || 'corporate',
        f.schemaVersion || 'features-1.0.0',
        ...featureKeys.map((k) => f[k] ?? 0),
        lbl.riskClass,
        lbl.confidence ?? 4,
        lbl.adjudicated ? 1 : 0
      ];
      lines.push(row.join(','));
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="headerguard-dataset.csv"');
    return res.send(lines.join('\n') + '\n');
  } catch (err) {
    return next(err);
  }
}

module.exports = { exportDataset };
