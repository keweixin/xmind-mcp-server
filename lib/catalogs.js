const STRUCTURES = [
  { id: 'map', className: 'org.xmind.ui.map', name: 'Mind Map (Center)', supportLevel: 'supported', bestFor: 'General knowledge mapping, brainstorming' },
  { id: 'map.unbalanced', className: 'org.xmind.ui.map.unbalanced', name: 'Mind Map (Unbalanced)', supportLevel: 'supported', bestFor: 'Asymmetric topics' },
  { id: 'logic.right', className: 'org.xmind.ui.logic.right', name: 'Logic Chart (Right)', supportLevel: 'supported', bestFor: 'Outlines, decisions, process flows' },
  { id: 'logic.left', className: 'org.xmind.ui.logic.left', name: 'Logic Chart (Left)', supportLevel: 'supported', bestFor: 'RTL or reverse flows' },
  { id: 'org-chart', className: 'org.xmind.ui.org-chart.normal', name: 'Organization Chart (Down)', supportLevel: 'supported', bestFor: 'Teams and hierarchies' },
  { id: 'org-chart.up', className: 'org.xmind.ui.org-chart.up', name: 'Organization Chart (Up)', supportLevel: 'supported', bestFor: 'Bottom-up hierarchies' },
  { id: 'fishbone.left', className: 'org.xmind.ui.fishbone.left', name: 'Fishbone (Left)', supportLevel: 'supported', bestFor: 'Root cause analysis' },
  { id: 'fishbone.right', className: 'org.xmind.ui.fishbone.right', name: 'Fishbone (Right)', supportLevel: 'supported', bestFor: 'Root cause analysis' },
  { id: 'tree.right', className: 'org.xmind.ui.tree.right', name: 'Tree (Right)', supportLevel: 'supported', bestFor: 'Document outlines' },
  { id: 'tree.left', className: 'org.xmind.ui.tree.left', name: 'Tree (Left)', supportLevel: 'supported', bestFor: 'RTL outlines' },
  { id: 'spreadsheet', className: 'org.xmind.ui.spreadsheet', name: 'Spreadsheet / Matrix', supportLevel: 'supported', bestFor: 'Comparisons and criteria tables' },
  { id: 'matrix', className: 'org.xmind.ui.spreadsheet', name: 'Matrix', supportLevel: 'alias', bestFor: 'Comparisons and criteria tables' },
  { id: 'timeline', className: 'org.xmind.ui.timeline.horizontal', name: 'Timeline', supportLevel: 'supported', bestFor: 'Chronological plans and histories' },
  { id: 'timeline.vertical', className: 'org.xmind.ui.timeline.vertical', name: 'Timeline (Vertical)', supportLevel: 'supported', bestFor: 'Vertical chronological plans' },
  { id: 'tree-table', className: 'org.xmind.ui.treetable', name: 'Tree Table', supportLevel: 'supported', bestFor: 'Tabular outlines' },
  { id: 'clockwise', className: 'org.xmind.ui.clockwise', name: 'Clockwise', supportLevel: 'supported', bestFor: 'Cyclical processes' },
  { id: 'anticlockwise', className: 'org.xmind.ui.anticlockwise', name: 'Anti-clockwise', supportLevel: 'supported', bestFor: 'Reverse cycles' },
  { id: 'brace', className: 'org.xmind.ui.brace', name: 'Brace', supportLevel: 'supported', bestFor: 'Categorization and grouping' },
  { id: 'tile', className: 'org.xmind.ui.tile', name: 'Tile', supportLevel: 'supported', bestFor: 'Dashboards and tiles' }
];

const STRUCTURE_CLASS_BY_ID = Object.fromEntries(STRUCTURES.map(item => [item.id, item.className]));
const STRUCTURE_ID_BY_CLASS = Object.fromEntries(STRUCTURES.map(item => [item.className, item.id]));

const MARKER_CATALOG = {
  priority: {
    description: 'Importance/priority levels 1-9',
    markers: ['priority-1', 'priority-2', 'priority-3', 'priority-4', 'priority-5', 'priority-6', 'priority-7', 'priority-8', 'priority-9'],
    supportLevel: 'supported'
  },
  task: {
    description: 'Task progress indicators',
    markers: ['task-start', 'task-quarter', 'task-half', 'task-three-quarters', 'task-done'],
    supportLevel: 'supported'
  },
  smile: {
    description: 'Emotional indicators',
    markers: ['smile-laugh', 'smile-smile', 'smile-neutral', 'smile-cry', 'smile-angry'],
    supportLevel: 'supported'
  },
  flag: {
    description: 'Color-coded flags',
    markers: ['flag-red', 'flag-blue', 'flag-green', 'flag-orange', 'flag-purple', 'flag-yellow'],
    supportLevel: 'supported'
  },
  star: {
    description: 'Star ratings and emphasis',
    markers: ['star-red', 'star-blue', 'star-green', 'star-orange', 'star-purple', 'star-yellow'],
    supportLevel: 'supported'
  },
  people: {
    description: 'People/role indicators',
    markers: ['people-red', 'people-blue', 'people-green', 'people-orange', 'people-purple'],
    supportLevel: 'supported'
  },
  arrow: {
    description: 'Directional indicators',
    markers: ['arrow-up', 'arrow-down', 'arrow-left', 'arrow-right'],
    supportLevel: 'supported'
  },
  symbol: {
    description: 'Warning and info symbols',
    markers: ['symbol-exclam', 'symbol-question', 'symbol-info', 'symbol-wait'],
    supportLevel: 'supported'
  },
  other: {
    description: 'Miscellaneous icons',
    markers: ['heart-red', 'lightbulb', 'lock', 'key', 'calendar', 'email', 'phone', 'clip', 'link'],
    supportLevel: 'supported'
  },
  richMedia: {
    description: 'Stickers, equations, audio notes, and custom attachments are preserved as extensions when exact native format is unknown.',
    markers: [],
    supportLevel: 'preserved'
  }
};

const VALID_MARKERS = new Set(Object.values(MARKER_CATALOG).flatMap(category => category.markers));

module.exports = {
  STRUCTURES,
  STRUCTURE_CLASS_BY_ID,
  STRUCTURE_ID_BY_CLASS,
  MARKER_CATALOG,
  VALID_MARKERS
};
