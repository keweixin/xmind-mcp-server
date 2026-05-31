const { VALID_MARKERS } = require('./catalogs');

function validateTree(tree) {
  const result = { valid: true, topics: 0, maxDepth: 0, maxBreadth: 0, warnings: [], stats: {} };
  const depthCounts = {};
  const markerSet = new Set();

  function walk(node, depth) {
    result.topics++;
    depthCounts[depth] = (depthCounts[depth] || 0) + 1;
    if (depth > result.maxDepth) result.maxDepth = depth;

    if (!node.title || node.title.trim().length === 0) {
      result.warnings.push(`Depth ${depth}: empty title found`);
      result.valid = false;
    }

    if (depth === 0 && node.title && node.title.length > 20) {
      result.warnings.push(`Root title too long (${node.title.length} chars): "${node.title}"`);
    } else if (depth <= 1 && node.title && node.title.length > 15) {
      result.warnings.push(`L${depth} title too long (${node.title.length} chars): "${node.title}"`);
    } else if (depth >= 2 && node.title && node.title.length > 25) {
      result.warnings.push(`L${depth} title too long (${node.title.length} chars): "${node.title}"`);
    }

    if (depth > 6) {
      result.warnings.push(`Depth ${depth} exceeds max of 6`);
    }

    const markers = node.markers || (node.marker ? [node.marker] : []);
    for (const m of markers) {
      markerSet.add(m);
      if (!VALID_MARKERS.has(m)) {
        result.warnings.push(`Invalid marker: "${m}"`);
      }
    }

    const children = node.children || [];
    if (children.length > result.maxBreadth) result.maxBreadth = children.length;

    if (children.length > 9) {
      result.warnings.push(`Node "${node.title}" has ${children.length} children (max recommended: 9)`);
    }

    if (depth === 0 && children.length < 2) {
      result.warnings.push('Root should have at least 2 children');
    }

    if (node.boundary && !node.boundary.title) {
      result.warnings.push(`Boundary at "${node.title}" has no title`);
    }

    if (node.callouts) {
      for (const c of node.callouts) {
        if (!c.title) result.warnings.push(`Callout at "${node.title}" has no title`);
      }
    }

    if (node.task) {
      if (node.task.progress !== undefined && (node.task.progress < 0 || node.task.progress > 100)) {
        result.warnings.push(`Task progress at "${node.title}" must be between 0 and 100`);
        result.valid = false;
      }
      if (node.task.dependencies && !Array.isArray(node.task.dependencies)) {
        result.warnings.push(`Task dependencies at "${node.title}" must be an array`);
        result.valid = false;
      }
    }

    for (const child of children) {
      walk(child, depth + 1);
    }
  }

  walk(tree, 0);

  result.stats = {
    depthDistribution: depthCounts,
    markersUsed: [...markerSet],
    hasRelationships: !!(tree.relationships && tree.relationships.length > 0),
    hasBoundaries: checkHasBoundaries(tree),
    hasCallouts: checkHasCallouts(tree),
    hasSummaries: checkHasSummaries(tree),
    hasTasks: checkHasTasks(tree),
    hasAttachments: checkHasAttachments(tree)
  };

  if (result.topics > 200) {
    result.warnings.push(`Total topics (${result.topics}) exceeds max of 200`);
  } else if (result.topics > 100) {
    result.warnings.push(`Total topics (${result.topics}) above recommended max of 100`);
  }

  return result;
}

function checkHasBoundaries(node) {
  if (node.boundary) return true;
  return (node.children || []).some(c => checkHasBoundaries(c));
}

function checkHasCallouts(node) {
  if (node.callouts && node.callouts.length > 0) return true;
  return (node.children || []).some(c => checkHasCallouts(c));
}

function checkHasSummaries(node) {
  if (node.summary || node.summaries) return true;
  return (node.children || []).some(c => checkHasSummaries(c));
}

function checkHasTasks(node) {
  if (node.task) return true;
  return (node.children || []).some(c => checkHasTasks(c));
}

function checkHasAttachments(node) {
  if (node.image || (node.attachments && node.attachments.length > 0)) return true;
  return (node.children || []).some(c => checkHasAttachments(c));
}

module.exports = { validateTree };
