module.exports = {
  name: 'minimal',
  displayName: 'Minimal',
  description: 'Three shades of gray — simple and clean',
  rootStyle: {
    fillColor: '#333333',
    textColor: '#FFFFFF',
    shapeClass: 'org.xmind.ui.roundedrect',
    fontFamily: 'Microsoft YaHei',
    fontSize: 22
  },
  branchColors: [
    '#555555', '#666666', '#777777'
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
  backgroundColor: '#FFFFFF',
  topicOverrides: {
    'central-topic': { 'fill-color': '#333333', 'text-color': '#FFFFFF', 'font-size': 22, 'font-weight': 'bold' },
    'main-topic': { 'text-color': '#FFFFFF', 'font-size': 16, 'font-weight': 'bold' },
    'subtopic': { 'font-size': 14 }
  }
};
