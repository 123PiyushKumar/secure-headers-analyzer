const ModelRun = require('../models/ModelRun');
const Scan = require('../models/Scan');
const Label = require('../models/Label');
const { triggerTraining, fetchModelComparison } = require('../services/mlClient');

async function trainModels(req, res, next) {
  try {
    const labels = await Label.find().lean();
    const labelMap = new Map();
    for (const l of labels) {
      // Prefer adjudicated label if multiple exist
      const key = String(l.scanId);
      if (!labelMap.has(key) || l.adjudicated) {
        labelMap.set(key, l);
      }
    }

    const scanIds = [...labelMap.keys()];
    const scans = await Scan.find({ _id: { $in: scanIds }, status: 'done' })
      .populate('originId', 'hostname category')
      .select('originId features riskClass')
      .lean();

    const dataset = scans
      .filter((s) => s.features && Object.keys(s.features).length > 0)
      .map((s) => ({
        originId: String(s.originId?._id || s.originId),
        features: s.features,
        label: labelMap.get(String(s._id)).riskClass
      }));

    const result = await triggerTraining({ dataset, params: req.body?.params || {} });

    if (Array.isArray(result.runs)) {
      for (const run of result.runs) {
        await ModelRun.create({
          name: run.name,
          version: run.version,
          params: run.params || {},
          metrics: run.metrics || {},
          splitHash: result.splitHash || '',
          trainedAt: new Date()
        });
      }
    }

    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function listModelRuns(_req, res, next) {
  try {
    const runs = await ModelRun.find().sort({ trainedAt: -1 }).limit(30).lean();
    return res.json({ items: runs });
  } catch (err) {
    return next(err);
  }
}

async function compareModels(_req, res, next) {
  try {
    const [latestRuns, liveComparison] = await Promise.all([
      ModelRun.find().sort({ trainedAt: -1 }).limit(10).lean(),
      fetchModelComparison()
    ]);

    return res.json({
      runs: latestRuns,
      liveComparison
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  trainModels,
  listModelRuns,
  compareModels
};
