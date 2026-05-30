const VALID_STRUCTURES = {
  'map': 'org.xmind.ui.map',
  'map.unbalanced': 'org.xmind.ui.map.unbalanced',
  'logic.right': 'org.xmind.ui.logic.right',
  'logic.left': 'org.xmind.ui.logic.left',
  'org-chart': 'org.xmind.ui.org-chart.normal',
  'org-chart.up': 'org.xmind.ui.org-chart.up',
  'fishbone.left': 'org.xmind.ui.fishbone.left',
  'fishbone.right': 'org.xmind.ui.fishbone.right',
  'tree.right': 'org.xmind.ui.tree.right',
  'tree.left': 'org.xmind.ui.tree.left',
  'spreadsheet': 'org.xmind.ui.spreadsheet',
  'clockwise': 'org.xmind.ui.clockwise',
  'anticlockwise': 'org.xmind.ui.anticlockwise',
  'brace': 'org.xmind.ui.brace',
  'tile': 'org.xmind.ui.tile'
};

function resolveStructureClass(structure) {
  return VALID_STRUCTURES[structure] || 'org.xmind.ui.map';
}

function applyMarkers(topicNode, markers) {
  if (!markers || markers.length === 0) return;
  if (!topicNode.markers) topicNode.markers = [];
  for (const m of markers) {
    topicNode.markers.push({ markerId: m });
  }
}

function buildRichNotes(notes) {
  if (!notes) return undefined;
  if (typeof notes === 'string') {
    return { plain: { content: notes } };
  }
  if (notes.html) {
    return {
      plain: { content: notes.plain || notes.html.replace(/<[^>]*>/g, '') },
      html: { content: notes.html }
    };
  }
  return { plain: { content: notes.plain || '' } };
}

function buildImage(image) {
  if (!image) return undefined;
  return {
    src: image.src,
    width: image.width || 200,
    height: image.height || 150
  };
}

function buildExtensions(extensions) {
  if (!extensions || extensions.length === 0) return undefined;
  return extensions.map(ext => ({
    provider: ext.provider || 'org.xmind.ui',
    content: ext.content || {}
  }));
}

module.exports = { resolveStructureClass, applyMarkers, buildRichNotes, buildImage, buildExtensions };
