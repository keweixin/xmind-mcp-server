const { buildContentJson } = require('../lib/tree-builder');
const { resolveTheme, getThemeList } = require('../lib/theme-engine');
const { validateTree } = require('../lib/validator');
const { resolveStructureClass } = require('../lib/style-engine');
const { hexToHsl, hslToHex, lightenColor, makeBranchGradient, contrastText } = require('../lib/color-engine');

let passed = 0;
let failed = 0;

function assert(condition, msg) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error(`FAIL: ${msg}`);
  }
}

// Color engine
const hsl = hexToHsl('#E74C3C');
assert(hsl.h > 0 && hsl.h < 10, 'HSL hue for red');
assert(hsl.s > 50, 'HSL saturation for red');
assert(hsl.l > 30 && hsl.l < 60, 'HSL lightness for red');

const back = hslToHex(hsl.h, hsl.s, hsl.l);
const backRgb = { r: parseInt(back.slice(1,3),16), g: parseInt(back.slice(3,5),16), b: parseInt(back.slice(5,7),16) };
const origRgb = { r: 0xE7, g: 0x4C, b: 0x3C };
assert(Math.abs(backRgb.r - origRgb.r) <= 1 && Math.abs(backRgb.g - origRgb.g) <= 1 && Math.abs(backRgb.b - origRgb.b) <= 1, `Round-trip HSL within tolerance: ${back} ≈ #e74c3c`);

const light = lightenColor('#333333', 30);
assert(light !== '#333333', 'Lighten changes color');

const grad = makeBranchGradient('#E74C3C');
assert(grad.fill === '#E74C3C', 'Gradient fill is original');
assert(grad.fillLight !== grad.fill, 'Gradient has lighter variant');
assert(typeof grad.textOnFill === 'string' && grad.textOnFill.startsWith('#'), 'Gradient provides text color');
assert(grad.textOnFillLighter === '#2C2C2C', 'Light fill gets dark text');

const ct = contrastText('#1A1A2E');
assert(ct === '#FFFFFF', 'Dark color gets white text');
const ct2 = contrastText('#F0F0F0');
assert(ct2 === '#1A1A1A', 'Light color gets dark text');

// Structure types
const structures = ['map', 'logic.right', 'org-chart', 'fishbone.left', 'tree.right', 'spreadsheet', 'clockwise', 'brace', 'tile'];
for (const s of structures) {
  const cls = resolveStructureClass(s);
  assert(cls.startsWith('org.xmind.ui'), `Structure ${s} resolves to XMind class`);
}
assert(resolveStructureClass('unknown') === 'org.xmind.ui.map', 'Unknown falls back to map');

// Themes
const themes = getThemeList();
assert(themes.length === 10, `10 themes loaded, got ${themes.length}`);
assert(themes.some(t => t.name === 'spectrum'), 'Spectrum theme exists');
assert(themes.some(t => t.name === 'neon'), 'Neon theme exists');

for (const t of themes) {
  const theme = resolveTheme(t.name);
  assert(theme.rootStyle.fillColor, `${t.name} has root fillColor`);
  assert(theme.branchColors.length >= 3, `${t.name} has >= 3 branch colors`);
}

// Validation
const validTree = {
  title: 'Test',
  children: [
    { title: 'A', children: [{ title: 'A1' }, { title: 'A2' }] },
    { title: 'B', children: [{ title: 'B1' }] }
  ]
};
const v = validateTree(validTree);
assert(v.valid === true, 'Valid tree passes');
assert(v.topics === 6, `6 topics (root + 5), got ${v.topics}`);
assert(v.maxDepth === 2, `Max depth 2, got ${v.maxDepth}`);

const emptyTitle = { title: '', children: [{ title: 'A' }] };
const v2 = validateTree(emptyTitle);
assert(v2.valid === false, 'Empty title fails validation');

const deepTree = { title: 'R', children: [{ title: 'L1', children: [{ title: 'L2', children: [{ title: 'L3', children: [{ title: 'L4', children: [{ title: 'L5', children: [{ title: 'L6', children: [{ title: 'L7' }] }] }] }] }] }] }] };
const v3 = validateTree(deepTree);
assert(v3.warnings.some(w => w.includes('exceeds max')), 'Deep tree gets warning');

// Tree builder
const spectrumTheme = resolveTheme('spectrum');
const content = buildContentJson(validTree, spectrumTheme);
assert(content.length === 1, 'One sheet generated');
assert(content[0].rootTopic.title === 'Test', 'Root title correct');
assert(content[0].rootTopic.children.attached.length === 2, '2 L1 children');
assert(content[0].rootTopic.structureClass === 'org.xmind.ui.map', 'Default structure is map');

// Test with structure override
const orgTree = { title: 'Team', structure: 'org-chart', children: [{ title: 'CEO', children: [{ title: 'CTO' }, { title: 'CFO' }] }] };
const orgContent = buildContentJson(orgTree, spectrumTheme);
assert(orgContent[0].rootTopic.structureClass === 'org.xmind.ui.org-chart.normal', 'Org-chart structure applied');

// Test with relationships
const relTree = {
  title: 'R',
  children: [
    { title: 'A', _ref: 'a', children: [{ title: 'A1' }] },
    { title: 'B', _ref: 'b', children: [{ title: 'B1' }] }
  ],
  relationships: [{ from: 'a', to: 'b', title: 'connects' }]
};
const relContent = buildContentJson(relTree, spectrumTheme);
assert(relContent[0].relationship.length === 1, '1 relationship generated');
assert(relContent[0].relationship[0].title === 'connects', 'Relationship label correct');

// Test with callouts
const calloutTree = {
  title: 'R',
  children: [
    { title: 'A', callouts: [{ title: 'Note!', marker: 'symbol-exclam' }] }
  ]
};
const calloutContent = buildContentJson(calloutTree, spectrumTheme);
const aNode = calloutContent[0].rootTopic.children.attached[0];
assert(aNode.children.detached.length === 1, 'Callout generated as detached child');
assert(aNode.children.detached[0].title === 'Note!', 'Callout title correct');

// Test with boundary
const boundaryTree = {
  title: 'R',
  children: [
    { title: 'A', boundary: { title: 'Group' }, children: [{ title: 'A1' }] }
  ]
};
const boundaryContent = buildContentJson(boundaryTree, spectrumTheme);
const aNode2 = boundaryContent[0].rootTopic.children.attached[0];
assert(aNode2.extensions && aNode2.extensions.length > 0, 'Boundary generates extension');

// Test with rich notes
const notesTree = {
  title: 'R',
  children: [
    { title: 'A', notes: { plain: 'text', html: '<b>text</b>' } }
  ]
};
const notesContent = buildContentJson(notesTree, spectrumTheme);
const aNode3 = notesContent[0].rootTopic.children.attached[0];
assert(aNode3.notes.plain.content === 'text', 'Plain note correct');
assert(aNode3.notes.html.content === '<b>text</b>', 'HTML note correct');

// Test with legend
const legendTree = {
  title: 'R',
  children: [{ title: 'A' }],
  legend: [{ markerId: 'priority-1', description: 'Critical' }]
};
const legendContent = buildContentJson(legendTree, spectrumTheme);
assert(legendContent[0].legend.markers.length === 1, 'Legend entry generated');

// Test theme URI
assert(spectrumTheme._xmindUri === 'xmind-theme:spectrum', 'Spectrum has XMind URI');
const contentWithTheme = buildContentJson(validTree, spectrumTheme);
assert(contentWithTheme[0].theme.uri === 'xmind-theme:spectrum', 'Theme URI in output');

// Summary
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
