module.exports = {
  name: 'sunset',
  displayName: 'Sunset',
  description: 'Warm oranges and reds — energetic and creative',
  rootStyle: {
    fillColor: '#C0392B',
    textColor: '#FFFFFF',
    shapeClass: 'org.xmind.ui.roundedrect',
    fontFamily: 'Microsoft YaHei',
    fontSize: 22
  },
  branchColors: [
    '#E74C3C', '#E67E22', '#D35400', '#F39C12', '#CB4335', '#CA6F1E'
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
  backgroundColor: '#FFF8F0',
  topicOverrides: {
    'central-topic': { 'fill-color': '#C0392B', 'text-color': '#FFFFFF', 'font-size': 22, 'font-weight': 'bold' },
    'main-topic': { 'text-color': '#FFFFFF', 'font-size': 16, 'font-weight': 'bold' },
    'subtopic': { 'font-size': 14 }
  }
};
