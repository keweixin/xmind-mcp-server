const path = require('path');
const fs = require('fs');
const { makeBranchGradient, lightenColor, hexToHsl, hslToHex, contrastText } = require('./color-engine');

const THEME_CACHE = {};
const BUILT_IN_THEMES = {
  'snowy-mountain': 'xmind-theme:snowy-mountain',
  'charcoal': 'xmind-theme:charcoal',
  'spectrum': 'xmind-theme:spectrum',
  'neon': 'xmind-theme:neon',
  'raspberry': 'xmind-theme:raspberry',
  'ocean': 'xmind-theme:ocean',
  'sakura': 'xmind-theme:sakura',
  'pumpkin': 'xmind-theme:pumpkin',
  'lavender': 'xmind-theme:lavender',
  'volcano': 'xmind-theme:volcano',
  'vitality': 'xmind-theme:vitality',
  'dusk': 'xmind-theme:dusk',
  'earth': 'xmind-theme:earth',
  'mineral': 'xmind-theme:mineral',
  'refreshing': 'xmind-theme:refreshing',
  'candy': 'xmind-theme:candy'
};

function resolveTheme(themeName) {
  if (!themeName) themeName = 'spectrum';
  if (THEME_CACHE[themeName]) return THEME_CACHE[themeName];

  const themePath = path.join(__dirname, '..', 'themes', `${themeName}.js`);
  if (!fs.existsSync(themePath)) {
    process.stderr.write(`[xmind-server] Theme "${themeName}" not found, falling back to "spectrum"\n`);
    return resolveTheme('spectrum');
  }

  const theme = require(themePath);
  theme._xmindUri = BUILT_IN_THEMES[themeName] || null;
  THEME_CACHE[themeName] = theme;
  return theme;
}

function applyTopicStyle(topicNode, depth, branchIndex, themeConfig, parentBranchColor) {
  const style = topicNode.style || {};

  if (depth === 0) {
    const root = themeConfig.rootStyle;
    Object.assign(style, {
      'fill-color': root.fillColor,
      'fill-color-type': 'solid',
      'text-color': root.textColor,
      'shape-class': root.shapeClass || 'org.xmind.ui.roundedrect',
      'font-family': root.fontFamily,
      'font-size': root.fontSize || 22,
      'font-weight': 'bold',
      'line-type': 'curve',
      'line-width': 3,
      'shadow': true,
      'opacity': 100
    });
    topicNode._branchColor = root.fillColor;
  } else if (depth === 1) {
    const rawColor = themeConfig.branchColors[branchIndex % themeConfig.branchColors.length];
    const grad = makeBranchGradient(rawColor);
    const bs = themeConfig.branchStyle;
    Object.assign(style, {
      'fill-color': grad.fill,
      'fill-color-type': 'solid',
      'text-color': grad.textOnFill,
      'shape-class': bs.shapeClass || 'org.xmind.ui.roundedrect',
      'font-family': bs.fontFamily,
      'font-size': bs.fontSize || 16,
      'font-weight': 'bold',
      'line-color': grad.line,
      'line-type': bs.lineType || 'curve',
      'line-width': 2,
      'shadow': true,
      'opacity': 100
    });
    topicNode._branchColor = rawColor;
    topicNode._branchGradient = grad;
  } else if (depth === 2) {
    const grad = parentBranchColor ? makeBranchGradient(parentBranchColor) : null;
    const ls = themeConfig.leafStyle;
    Object.assign(style, {
      'fill-color': grad ? grad.fillLight : '#E8E8E8',
      'fill-color-type': 'solid',
      'text-color': grad ? grad.textOnFillLight : '#333333',
      'shape-class': ls.shapeClass || 'org.xmind.ui.roundedrect',
      'font-family': ls.fontFamily,
      'font-size': ls.fontSize || 14,
      'font-weight': 'normal',
      'line-color': grad ? grad.lineLight : '#999999',
      'line-type': ls.lineType || 'curve',
      'line-width': 2,
      'opacity': 100
    });
    topicNode._branchColor = parentBranchColor;
  } else if (depth === 3) {
    const grad = parentBranchColor ? makeBranchGradient(parentBranchColor) : null;
    const ls = themeConfig.leafStyle;
    Object.assign(style, {
      'fill-color': grad ? grad.fillLighter : '#F0F0F0',
      'fill-color-type': 'solid',
      'text-color': grad ? grad.textOnFillLighter : '#444444',
      'shape-class': ls.shapeClass || 'org.xmind.ui.roundedrect',
      'font-family': ls.fontFamily,
      'font-size': 13,
      'font-weight': 'normal',
      'line-color': grad ? grad.lineLight : '#AAAAAA',
      'line-type': ls.lineType || 'curve',
      'line-width': 1,
      'opacity': 100
    });
    topicNode._branchColor = parentBranchColor;
  } else {
    const grad = parentBranchColor ? makeBranchGradient(parentBranchColor) : null;
    const ls = themeConfig.leafStyle;
    Object.assign(style, {
      'fill-color': grad ? grad.fillLightest : '#F5F5F5',
      'fill-color-type': 'solid',
      'text-color': '#555555',
      'shape-class': 'org.xmind.ui.roundedrect',
      'font-family': ls.fontFamily,
      'font-size': 12,
      'font-weight': 'normal',
      'line-color': grad ? grad.lineLight : '#BBBBBB',
      'line-type': ls.lineType || 'curve',
      'line-width': 1,
      'opacity': 100
    });
    topicNode._branchColor = parentBranchColor;
  }

  topicNode.style = style;
  return topicNode;
}

function applyBoundaryStyle(boundary, branchColor) {
  const grad = branchColor ? makeBranchGradient(branchColor) : null;
  boundary.style = {
    'fill-color': grad ? grad.fillLightest : '#F0F0F0',
    'fill-color-type': 'solid',
    'border-color': grad ? grad.line : '#CCCCCC',
    'border-width': 1,
    'border-type': 'dashed',
    'shape-class': 'org.xmind.ui.boundary.roundedrect',
    'opacity': 60
  };
  return boundary;
}

function applyRelationshipStyle(rel, themeConfig) {
  rel.style = {
    'line-type': 'curve',
    'line-color': themeConfig.branchColors ? themeConfig.branchColors[0] : '#666666',
    'line-width': 1,
    'line-pattern': 'dashed',
    'opacity': 80
  };
  return rel;
}

function applyCalloutStyle(callout, branchColor) {
  const grad = branchColor ? makeBranchGradient(branchColor) : null;
  callout.style = {
    'fill-color': grad ? grad.fillLight : '#FFF9C4',
    'text-color': grad ? grad.textOnFillLight : '#5D4037',
    'shape-class': 'org.xmind.ui.roundedrect',
    'font-size': 12,
    'font-style': 'italic',
    'opacity': 90,
    'border-color': grad ? grad.line : '#FFD54F',
    'border-width': 1,
    'border-type': 'solid'
  };
  return callout;
}

function getThemeList() {
  const themesDir = path.join(__dirname, '..', 'themes');
  const files = fs.readdirSync(themesDir).filter(f => f.endsWith('.js'));
  const list = [];
  for (const file of files) {
    const theme = require(path.join(themesDir, file));
    list.push({
      name: theme.name,
      displayName: theme.displayName,
      description: theme.description,
      rootColor: theme.rootStyle.fillColor,
      branchColors: theme.branchColors,
      supportsXmindUri: !!BUILT_IN_THEMES[theme.name]
    });
  }
  return list;
}

module.exports = { resolveTheme, applyTopicStyle, applyBoundaryStyle, applyRelationshipStyle, applyCalloutStyle, getThemeList, BUILT_IN_THEMES };
