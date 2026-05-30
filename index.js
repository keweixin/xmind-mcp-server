const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { z } = require('zod');
const { validateTree } = require('./lib/validator');
const { resolveTheme, getThemeList } = require('./lib/theme-engine');
const { buildContentJson } = require('./lib/tree-builder');
const { packageXmind } = require('./lib/packager');
const { resolveStructureClass } = require('./lib/style-engine');

const server = new McpServer({
  name: 'xmind-server',
  version: '2.0.0'
});

const boundarySchema = z.object({
  title: z.string().optional().describe('Boundary label'),
  style: z.record(z.any()).optional().describe('Custom boundary style overrides')
});

const calloutSchema = z.object({
  title: z.string().describe('Callout text'),
  marker: z.string().optional().describe('Marker ID for callout')
});

const imageSchema = z.object({
  src: z.string().describe('Image path in archive (e.g. attachments/img.png)'),
  width: z.number().optional().describe('Image width in pixels'),
  height: z.number().optional().describe('Image height in pixels')
});

const notesSchema = z.union([
  z.string().describe('Plain text note'),
  z.object({
    plain: z.string().optional().describe('Plain text content'),
    html: z.string().optional().describe('HTML rich text content')
  })
]);

const relationshipSchema = z.object({
  from: z.string().describe('_ref ID of source topic'),
  to: z.string().describe('_ref ID of target topic'),
  title: z.string().optional().describe('Relationship label'),
  style: z.record(z.any()).optional().describe('Custom relationship style')
});

const legendItemSchema = z.object({
  markerId: z.string().describe('Marker ID'),
  description: z.string().describe('What this marker means')
});

const treeSchema = z.object({
  title: z.string().describe('Topic title'),
  structure: z.enum([
    'map', 'map.unbalanced', 'logic.right', 'logic.left',
    'org-chart', 'org-chart.up', 'fishbone.left', 'fishbone.right',
    'tree.right', 'tree.left', 'spreadsheet', 'clockwise',
    'anticlockwise', 'brace', 'tile'
  ]).optional().describe('Layout structure type for this topic\'s children'),
  theme: z.string().optional().describe('Theme name (spectrum, charcoal, snowy-mountain, neon, sakura, ocean, forest, sunset, minimal, professional)'),
  _ref: z.string().optional().describe('Reference ID for creating relationships between topics'),
  markers: z.array(z.string()).optional().describe('Array of XMind marker IDs (e.g. ["priority-1", "flag-red"])'),
  marker: z.string().optional().describe('Single XMind marker ID (shorthand for markers with one item)'),
  label: z.union([z.string(), z.array(z.string())]).optional().describe('Label tag(s)'),
  notes: notesSchema.optional().describe('Note content (plain text or {plain, html} object)'),
  href: z.string().optional().describe('Hyperlink URL'),
  image: imageSchema.optional().describe('Embedded image'),
  folded: z.boolean().optional().describe('Whether children are collapsed'),
  width: z.number().optional().describe('Topic width override'),
  boundary: boundarySchema.optional().describe('Visual boundary/group around this topic\'s children'),
  callouts: z.array(calloutSchema).optional().describe('Floating callout annotations on this topic'),
  extensions: z.array(z.object({
    provider: z.string().optional(),
    content: z.record(z.any()).optional()
  })).optional().describe('Custom extensions'),
  children: z.array(z.lazy(() => treeSchema)).optional().describe('Child topics')
});

const fullInputSchema = z.object({
  tree: treeSchema.describe('The mind map tree structure'),
  relationships: z.array(relationshipSchema).optional().describe('Relationships between topics (use _ref IDs to reference topics)'),
  legend: z.array(legendItemSchema).optional().describe('Legend entries explaining markers used'),
  settings: z.record(z.any()).optional().describe('Sheet-level settings'),
  outputPath: z.string().optional().describe('Output .xmind file path (default: Desktop/<title>.xmind)'),
  fontFamily: z.string().optional().describe('Override font family (default: Microsoft YaHei)')
});

server.tool(
  'generate_xmind',
  `Generate a professional XMind mind map file. Supports: 15 structure types, 10 themes, markers, labels, rich notes (plain/HTML), images, boundaries, callouts, relationships, custom extensions, legends, and up to 6 levels deep. Use _ref on topics to create relationships between them.`,
  fullInputSchema.shape,
  async ({ tree, relationships, legend, settings, outputPath, fontFamily }) => {
    const fullTree = { ...tree };
    if (relationships) fullTree.relationships = relationships;
    if (legend) fullTree.legend = legend;
    if (settings) fullTree.settings = settings;

    const validation = validateTree(fullTree);
    const themeName = fullTree.theme || 'spectrum';
    const themeConfig = resolveTheme(themeName);
    const contentJson = buildContentJson(fullTree, themeConfig, fontFamily);
    const filePath = await packageXmind(contentJson, outputPath);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          path: filePath,
          topics: validation.topics,
          maxDepth: validation.maxDepth,
          theme: themeName,
          warnings: validation.warnings,
          stats: validation.stats
        }, null, 2)
      }]
    };
  }
);

server.tool(
  'list_themes',
  'List available XMind mind map themes with color previews and descriptions.',
  {},
  async () => {
    const themes = getThemeList();
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ themes }, null, 2)
      }]
    };
  }
);

server.tool(
  'validate_tree',
  'Validate a mind map tree structure for quality (depth, breadth, title length, markers, boundaries, callouts, relationships).',
  {
    tree: treeSchema.describe('The mind map tree structure to validate')
  },
  async ({ tree }) => {
    const result = validateTree(tree);
    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2)
      }]
    };
  }
);

server.tool(
  'get_structure_types',
  'List all available XMind structure/layout types with descriptions and use cases.',
  {},
  async () => {
    const structures = [
      { id: 'map', name: 'Mind Map (Center)', description: 'Classic radial mind map, center topic with branches on both sides', bestFor: 'General knowledge mapping, brainstorming' },
      { id: 'map.unbalanced', name: 'Mind Map (Unbalanced)', description: 'Like map but branches can be on one side only', bestFor: 'Asymmetric topics, left-heavy content' },
      { id: 'logic.right', name: 'Logic Chart (Right)', description: 'Tree flowing left to right', bestFor: 'Outlines, decision trees, process flows' },
      { id: 'logic.left', name: 'Logic Chart (Left)', description: 'Tree flowing right to left', bestFor: 'RTL content, reverse flows' },
      { id: 'org-chart', name: 'Organization Chart (Down)', description: 'Top-down hierarchical chart', bestFor: 'Team structures, hierarchies, org charts' },
      { id: 'org-chart.up', name: 'Organization Chart (Up)', description: 'Bottom-up hierarchical chart', bestFor: 'Bottom-up reporting structures' },
      { id: 'fishbone.left', name: 'Fishbone (Left)', description: 'Cause-effect diagram, head faces left', bestFor: 'Root cause analysis, problem solving' },
      { id: 'fishbone.right', name: 'Fishbone (Right)', description: 'Cause-effect diagram, head faces right', bestFor: 'Root cause analysis (right-aligned)' },
      { id: 'tree.right', name: 'Tree (Right)', description: 'Indented tree list expanding right', bestFor: 'Document outlines, table of contents' },
      { id: 'tree.left', name: 'Tree (Left)', description: 'Indented tree list expanding left', bestFor: 'RTL outlines' },
      { id: 'spreadsheet', name: 'Spreadsheet', description: 'Two-dimensional matrix layout', bestFor: 'Feature comparison, criteria evaluation' },
      { id: 'clockwise', name: 'Clockwise', description: 'Radial clockwise layout', bestFor: 'Cyclical processes, time-based flows' },
      { id: 'anticlockwise', name: 'Anti-clockwise', description: 'Radial counter-clockwise layout', bestFor: 'Reverse cyclical processes' },
      { id: 'brace', name: 'Brace', description: 'Brace-style grouping layout', bestFor: 'Categorization, grouping' },
      { id: 'tile', name: 'Tile', description: 'Grid/tile layout', bestFor: 'Comparison tables, dashboards' }
    ];
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ structures }, null, 2)
      }]
    };
  }
);

server.tool(
  'get_marker_catalog',
  'List all available XMind marker IDs organized by category (priority, task, smile, flag, star, people, arrow, symbol, other).',
  {},
  async () => {
    const catalog = {
      priority: {
        description: 'Importance/priority levels 1-9',
        markers: ['priority-1', 'priority-2', 'priority-3', 'priority-4', 'priority-5', 'priority-6', 'priority-7', 'priority-8', 'priority-9']
      },
      task: {
        description: 'Task progress indicators',
        markers: ['task-start', 'task-quarter', 'task-half', 'task-three-quarters', 'task-done']
      },
      smile: {
        description: 'Emotional indicators',
        markers: ['smile-laugh', 'smile-smile', 'smile-neutral', 'smile-cry', 'smile-angry']
      },
      flag: {
        description: 'Color-coded flags for categorization',
        markers: ['flag-red', 'flag-blue', 'flag-green', 'flag-orange', 'flag-purple', 'flag-yellow']
      },
      star: {
        description: 'Star ratings and emphasis',
        markers: ['star-red', 'star-blue', 'star-green', 'star-orange', 'star-purple', 'star-yellow']
      },
      people: {
        description: 'People/role indicators',
        markers: ['people-red', 'people-blue', 'people-green', 'people-orange', 'people-purple']
      },
      arrow: {
        description: 'Directional indicators',
        markers: ['arrow-up', 'arrow-down', 'arrow-left', 'arrow-right']
      },
      symbol: {
        description: 'Warning and info symbols',
        markers: ['symbol-exclam', 'symbol-question', 'symbol-info', 'symbol-wait']
      },
      other: {
        description: 'Miscellaneous icons',
        markers: ['heart-red', 'lightbulb', 'lock', 'key', 'calendar', 'email', 'phone', 'clip', 'link']
      }
    };
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ catalog }, null, 2)
      }]
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write('[xmind-server] v2.0.0 Running on stdio\n');
}

main().catch(err => {
  process.stderr.write(`[xmind-server] Fatal: ${err.message}\n`);
  process.exit(1);
});
