# Contributing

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

1. Add the mapping in `lib/style-engine.js` `VALID_STRUCTURES`
2. Add the enum value in `index.js` `treeSchema.structure`
3. Add the description in `get_structure_types` tool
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
