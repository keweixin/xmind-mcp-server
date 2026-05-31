# Contributing

Thanks for helping improve `xmind-mcp-server`. The project is a local-file-first MCP server, so changes should preserve safe local file behavior, stable MCP tool contracts, and valid `.xmind` archives.

## Development Setup

```bash
npm install
npm test
```

Before opening a PR, run:

```bash
npm test
npm pack --dry-run
```

## Contribution Areas

- MCP tools: add or refine tools in `lib/mcp-tools.js`.
- Workbook model: keep normalized `Workbook -> Sheet -> Topic` behavior in `lib/workbook-model.js` backwards compatible.
- File IO: keep `.xmind` zip writing atomic and manifest-aware in `lib/packager.js`.
- Import/export: add converters without changing existing Markdown/OPML output unexpectedly.
- XMind feature support: if exact native format is uncertain, prefer read-preserve-write and document `supportLevel: "preserved"`.

## Pull Request Checklist

- Keep existing public tool names compatible.
- Add tests for new behavior in `test/workbench.test.js` or `test/test.js`.
- Validate negative cases for path safety, invalid archives, patch conflicts, or broken relationships where relevant.
- Update `README.md` when tool behavior or support level changes.
- Do not commit generated `.xmind` files, local indexes, secrets, or `node_modules`.

## Adding a New Theme

1. Create `themes/your-theme.js`:

```javascript
module.exports = {
  name: 'your-theme',           // kebab-case identifier
  displayName: 'Your Theme',    // Human-readable name
  description: 'Description',   // One-line description
  rootStyle: {
    fillColor: '#1A1A2E',       // Root node background
    textColor: '#FFFFFF',        // Root node text
    shapeClass: 'org.xmind.ui.roundedrect',
    fontFamily: 'Microsoft YaHei',
    fontSize: 22
  },
  branchColors: [               // 3-8 colors, one per L1 branch
    '#546E7A', '#78909C', '#37474F'
  ],
  branchStyle: {
    shapeClass: 'org.xmind.ui.roundedrect',
    lineType: 'curve',
    fontFamily: 'Microsoft YaHei',
    fontSize: 16
  },
  leafStyle: {
    shapeClass: 'org.xmind.ui.roundedrect',
    lineType: 'curve',
    fontFamily: 'Microsoft YaHei',
    fontSize: 14
  },
  backgroundColor: '#F5F5F5',
  topicOverrides: {              // XMind native theme compatibility
    'central-topic': { 'fill-color': '#1A1A2E', 'text-color': '#FFFFFF' },
    'main-topic': { 'text-color': '#FFFFFF' },
    'subtopic': {}
  }
};
```

2. If the theme matches an XMind built-in, add the URI mapping in `lib/theme-engine.js` `BUILT_IN_THEMES`.

3. Run tests: `npm test`

4. Submit a PR!

## Adding a New Structure Type

1. Add the structure metadata in `lib/catalogs.js`.
2. Confirm `resolveStructureClass` in `lib/style-engine.js` resolves it.
3. Add or update tests that prove the structure is listed and serializes correctly.
4. Run tests and submit a PR

## Running Tests

```bash
npm test
```

## Code Style

- CommonJS (`require`/`module.exports`)
- No TypeScript, no ESM
- `const` over `let`, never `var`
- Lowercase with hyphens for filenames
