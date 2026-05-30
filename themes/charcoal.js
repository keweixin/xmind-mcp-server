module.exports = {
  name: 'charcoal',
  displayName: 'Charcoal',
  description: 'Muted grays and blues — professional and serious',
  rootStyle: {
    fillColor: '#1A1A2E',
    textColor: '#FFFFFF',
    shapeClass: 'org.xmind.ui.roundedrect',
    fontFamily: 'Microsoft YaHei',
    fontSize: 22
  },
  branchColors: [
    '#546E7A', '#78909C', '#37474F', '#455A64', '#607D8B', '#90A4AE'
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
  topicOverrides: {
    'central-topic': { 'fill-color': '#1A1A2E', 'text-color': '#FFFFFF', 'font-size': 22, 'font-weight': 'bold' },
    'main-topic': { 'text-color': '#FFFFFF', 'font-size': 16, 'font-weight': 'bold' },
    'subtopic': { 'font-size': 14 }
  }
};
