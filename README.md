# xmind-mcp-server

An [MCP (Model Context Protocol)](https://modelcontextprotocol.io/) server for generating professional XMind mind map files. Works with Claude Code, Cursor, VS Code Copilot, Windsurf, and any MCP-compatible AI tool.

## Features

- **15 Structure Types** — Mind map, logic chart, org chart, fishbone, tree, spreadsheet, clockwise, brace, tile, and more
- **10 Built-in Themes** — Spectrum, Charcoal, Snowy Mountain, Neon, Sakura, Ocean, Forest, Sunset, Minimal, Professional
- **HSL Color Engine** — Professional gradient color inheritance with automatic contrast text
- **6 Levels Deep** — Support for complex topic hierarchies with depth-aware styling
- **Relationships** — Cross-branch connections with labels between any topics
- **Boundaries** — Visual grouping boxes around sibling topics
- **Callouts** — Floating annotations on important topics
- **Rich Notes** — Plain text and HTML formatted notes
- **Markers** — 50+ markers: priority, task progress, flags, stars, people, symbols, emojis
- **Legend** — Auto-generated marker explanation legend
- **Mixed Structures** — Different structure types at different branches in the same map
- **XMind Zen Format** — Generates modern XMind 2020+ format (content.json)

## Quick Start

### Install

```bash
git clone https://github.com/nicepkg/xmind-mcp-server.git
cd xmind-mcp-server
npm install
```

### Configure with Claude Code

Add to your `~/.claude/mcp-configs/mcp-servers.json`:

```json
{
  "mcpServers": {
    "xmind-server": {
      "command": "node",
      "args": ["/path/to/xmind-mcp-server/index.js"]
    }
  }
}
```

### Configure with Cursor

Create `.cursor/mcp.json` in your project:

```json
{
  "mcpServers": {
    "xmind-server": {
      "command": "node",
      "args": ["/path/to/xmind-mcp-server/index.js"]
    }
  }
}
```

### Configure with VS Code Copilot

Add to `.vscode/mcp.json`:

```json
{
  "servers": {
    "xmind-server": {
      "type": "stdio",
      "command": "node",
      "args": ["/path/to/xmind-mcp-server/index.js"]
    }
  }
}
```

### Configure with Windsurf

Add to `.windsurf/mcp.json`:

```json
{
  "mcpServers": {
    "xmind-server": {
      "command": "node",
      "args": ["/path/to/xmind-mcp-server/index.js"]
    }
  }
}
```

### Use with npx (no clone needed)

```json
{
  "mcpServers": {
    "xmind-server": {
      "command": "npx",
      "args": ["-y", "xmind-mcp-server"]
  }
}
```

## Usage

Once configured, just tell your AI:

```
Generate a mind map about Machine Learning
```

```
Create an org chart for our team structure
```

```
Make a fishbone diagram for root cause analysis of the production outage
```

The AI will automatically use the `generate_xmind` tool to create a professional `.xmind` file on your Desktop.

## MCP Tools

### `generate_xmind`

Generate an XMind mind map file from a structured tree.

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `tree` | object | Yes | The mind map tree structure |
| `outputPath` | string | No | Output .xmind file path (default: Desktop/\<title\>.xmind) |
| `fontFamily` | string | No | Override font family (default: Microsoft YaHei) |
| `relationships` | array | No | Cross-branch relationships |
| `legend` | array | No | Marker legend entries |

**Tree node structure:**

```json
{
  "title": "Root Topic",
  "structure": "map",
  "theme": "spectrum",
  "_ref": "optional-ref-id",
  "markers": ["priority-1"],
  "label": "tag",
  "notes": { "plain": "Note text", "html": "<b>Rich</b> note" },
  "href": "https://example.com",
  "image": { "src": "attachments/img.png", "width": 200, "height": 150 },
  "boundary": { "title": "Group Label" },
  "callouts": [{ "title": "Important note", "marker": "symbol-exclam" }],
  "folded": false,
  "children": [...]
}
```

**Example:**

```json
{
  "tree": {
    "title": "Project Plan",
    "structure": "map",
    "theme": "ocean",
    "children": [
      {
        "title": "Frontend",
        "_ref": "frontend",
        "markers": ["priority-1"],
        "boundary": { "title": "Client Side" },
        "children": [
          {
            "title": "React",
            "notes": "v18 with TypeScript",
            "children": [
              { "title": "Components" },
              { "title": "State Management" },
              { "title": "Routing" }
            ]
          },
          { "title": "Testing" }
        ]
      },
      {
        "title": "Backend",
        "_ref": "backend",
        "markers": ["priority-2"],
        "children": [
          { "title": "API Design" },
          { "title": "Database" }
        ]
      }
    ]
  },
  "relationships": [
    { "from": "frontend", "to": "backend", "title": "API calls" }
  ],
  "legend": [
    { "markerId": "priority-1", "description": "Critical" },
    { "markerId": "priority-2", "description": "Important" }
  ]
}
```

### `list_themes`

List all available themes with color previews.

### `get_structure_types`

List all 15 structure types with descriptions and use cases.

### `get_marker_catalog`

List all 50+ available markers organized by category.

### `validate_tree`

Validate a tree structure for quality (depth, breadth, markers, etc.).

## Structure Types

| ID | Name | Best For |
|----|------|----------|
| `map` | Mind Map (Center) | General knowledge mapping, brainstorming |
| `map.unbalanced` | Mind Map (Unbalanced) | Asymmetric topics |
| `logic.right` | Logic Chart (Right) | Outlines, decision trees, process flows |
| `logic.left` | Logic Chart (Left) | RTL content |
| `org-chart` | Organization Chart (Down) | Team structures, hierarchies |
| `org-chart.up` | Organization Chart (Up) | Bottom-up reporting |
| `fishbone.left` | Fishbone (Left) | Root cause analysis |
| `fishbone.right` | Fishbone (Right) | Root cause analysis (right-aligned) |
| `tree.right` | Tree (Right) | Document outlines, table of contents |
| `tree.left` | Tree (Left) | RTL outlines |
| `spreadsheet` | Spreadsheet | Feature comparison, criteria evaluation |
| `clockwise` | Clockwise | Cyclical processes, time-based flows |
| `anticlockwise` | Anti-clockwise | Reverse cyclical processes |
| `brace` | Brace | Categorization, grouping |
| `tile` | Tile | Comparison tables, dashboards |

**Mixed structures**: Set different `structure` on sub-topics. For example, root uses `map`, a "Team" branch uses `org-chart`, and a "Root Cause" branch uses `fishbone.left`.

## Themes

| Theme | Root Color | Branch Colors | Best For |
|-------|-----------|---------------|----------|
| **spectrum** | Dark | Rainbow 8-color | Universal |
| **charcoal** | Deep navy | Muted grays/blues | Business |
| **snowy-mountain** | Slate | Cool blues/teals | Academic |
| **neon** | Black | Neon bright on dark | Tech |
| **sakura** | Plum | Pink/rose | Elegant |
| **ocean** | Deep blue | Blue spectrum | Business |
| **forest** | Forest | Greens/earths | Education |
| **sunset** | Crimson | Warm oranges/reds | Creative |
| **minimal** | Dark | 3 shades of gray | Simple |
| **professional** | Slate | Corporate blues | Formal |

## Color System

The HSL color engine automatically creates professional gradient effects:

- **L1 branches**: Full branch color (bold, with shadow)
- **L2 nodes**: Branch color +12% lightness
- **L3 nodes**: Branch color +22% lightness, -10% saturation
- **L4+ nodes**: Branch color +32% lightness, -15% saturation
- **Text color**: Auto-calculated for contrast (white on dark, dark on light)

## Markers

| Category | Markers |
|----------|---------|
| Priority | `priority-1` through `priority-9` |
| Task | `task-start`, `task-quarter`, `task-half`, `task-three-quarters`, `task-done` |
| Smiley | `smile-laugh`, `smile-smile`, `smile-neutral`, `smile-cry`, `smile-angry` |
| Flags | `flag-red`, `flag-blue`, `flag-green`, `flag-orange`, `flag-purple`, `flag-yellow` |
| Stars | `star-red`, `star-blue`, `star-green`, `star-orange`, `star-purple`, `star-yellow` |
| People | `people-red`, `people-blue`, `people-green`, `people-orange`, `people-purple` |
| Arrows | `arrow-up`, `arrow-down`, `arrow-left`, `arrow-right` |
| Symbols | `symbol-exclam`, `symbol-question`, `symbol-info`, `symbol-wait` |
| Other | `heart-red`, `lightbulb`, `lock`, `key`, `calendar`, `email`, `phone`, `clip`, `link` |

## Architecture

```
xmind-mcp-server/
├── index.js              # MCP server entry (stdio transport, 5 tools)
├── lib/
│   ├── color-engine.js   # HSL color math, gradient generation
│   ├── id-generator.js   # UUID generation
│   ├── packager.js       # ZIP assembly (content.json + metadata.json + manifest.json)
│   ├── style-engine.js   # Structure resolution, markers, rich notes, images
│   ├── theme-engine.js   # Theme loading, style application per depth level
│   ├── tree-builder.js   # Simplified tree → XMind Zen JSON conversion
│   └── validator.js      # Tree structure validation
└── themes/               # 10 theme definition modules
    ├── spectrum.js
    ├── charcoal.js
    ├── ...
    └── professional.js
```

**How it works:**

```
AI generates simplified tree → MCP server converts to XMind Zen JSON
                                → Applies theme + HSL colors
                                → Packages as .xmind ZIP
                                → Saves to Desktop
```

The AI only needs to produce a simple tree structure — the server handles all XMind format details, styling, and file packaging.

## Requirements

- Node.js >= 18

## License

MIT
