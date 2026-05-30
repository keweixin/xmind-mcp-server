const { generateId } = require('./id-generator');
const { resolveStructureClass, applyMarkers, buildRichNotes, buildImage, buildExtensions } = require('./style-engine');
const { applyTopicStyle, applyBoundaryStyle, applyRelationshipStyle, applyCalloutStyle } = require('./theme-engine');

function buildContentJson(tree, themeConfig, fontFamily) {
  const idMap = {};

  const structureClass = resolveStructureClass(tree.structure || 'map');
  const rootTopic = buildTopic(tree, 0, 0, themeConfig, null, fontFamily, idMap);
  rootTopic.structureClass = structureClass;

  const sheet = {
    id: generateId(),
    title: tree.title || 'Sheet 1',
    rootTopic
  };

  if (themeConfig._xmindUri) {
    sheet.theme = { uri: themeConfig._xmindUri, title: themeConfig.displayName };
  }

  const relationships = buildRelationships(tree, idMap, themeConfig);
  if (relationships.length > 0) {
    sheet.relationship = relationships;
  }

  if (tree.legend) {
    sheet.legend = buildLegend(tree.legend);
  }

  if (tree.settings) {
    sheet.settings = tree.settings;
  }

  return [sheet];
}

function buildTopic(node, depth, branchIndex, themeConfig, parentBranchColor, fontFamily, idMap) {
  const topic = {
    id: generateId(),
    class: 'topic',
    title: node.title
  };

  idMap[topic.id] = node;
  if (node._ref) idMap[node._ref] = topic.id;

  applyTopicStyle(topic, depth, branchIndex, themeConfig, parentBranchColor);

  if (fontFamily && topic.style) {
    topic.style['font-family'] = fontFamily;
  }

  if (node.structure) {
    topic.structureClass = resolveStructureClass(node.structure);
  }

  const markers = node.markers || (node.marker ? [node.marker] : []);
  if (markers.length > 0) {
    applyMarkers(topic, markers);
  }

  if (node.label) {
    topic.labels = Array.isArray(node.label) ? node.label : [node.label];
  }

  const notes = buildRichNotes(node.notes);
  if (notes) topic.notes = notes;

  if (node.href) topic.href = node.href;

  const image = buildImage(node.image);
  if (image) topic.image = image;

  if (node.folded) topic.folded = true;

  if (node.width) topic.width = node.width;

  const extensions = buildExtensions(node.extensions);
  if (extensions) topic.extensions = extensions;

  const children = node.children || [];
  const attached = [];

  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    const childTopic = buildTopic(
      child,
      depth + 1,
      depth === 0 ? i : branchIndex,
      themeConfig,
      topic._branchColor || parentBranchColor,
      fontFamily,
      idMap
    );
    attached.push(childTopic);
  }

  if (node.boundary) {
    const boundary = {
      id: generateId(),
      class: 'boundary',
      title: node.boundary.title || ''
    };
    applyBoundaryStyle(boundary, topic._branchColor);
    if (node.boundary.style) Object.assign(boundary.style, node.boundary.style);
    if (!topic.extensions) topic.extensions = [];
    topic.extensions.push({
      provider: 'org.xmind.ui.boundary',
      content: boundary
    });
  }

  if (node.callouts && node.callouts.length > 0) {
    const calloutTopics = node.callouts.map(c => {
      const callout = {
        id: generateId(),
        class: 'topic',
        title: c.title
      };
      applyCalloutStyle(callout, topic._branchColor);
      if (c.marker) {
        callout.markers = [{ markerId: c.marker }];
      }
      idMap[callout.id] = c;
      return callout;
    });
    if (attached.length > 0 || calloutTopics.length > 0) {
      if (!topic.children) topic.children = {};
      topic.children.detached = calloutTopics;
    }
  }

  if (attached.length > 0) {
    if (!topic.children) topic.children = {};
    topic.children.attached = attached;
  }

  delete topic._branchColor;
  delete topic._branchGradient;

  return topic;
}

function buildRelationships(tree, idMap, themeConfig) {
  const rels = tree.relationships || [];
  return rels.map(rel => {
    const end1Id = idMap[rel.from];
    const end2Id = idMap[rel.to];
    if (!end1Id || !end2Id) return null;

    const relationship = {
      id: generateId(),
      class: 'relationship',
      end1Id: end1Id,
      end2Id: end2Id
    };

    if (rel.title) relationship.title = rel.title;
    applyRelationshipStyle(relationship, themeConfig);

    if (rel.style) {
      Object.assign(relationship.style, rel.style);
    }

    return relationship;
  }).filter(Boolean);
}

function buildLegend(legendConfig) {
  const legend = {
    class: 'legend',
    markers: []
  };

  if (Array.isArray(legendConfig)) {
    legend.markers = legendConfig.map(m => ({
      markerId: m.markerId,
      description: m.description || ''
    }));
  }

  return legend;
}

module.exports = { buildContentJson };
