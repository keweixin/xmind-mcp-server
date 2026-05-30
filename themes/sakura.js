module.exports = {
  name: 'sakura',
  displayName: 'Sakura',
  description: 'Pink and rose tones — soft and elegant',
  rootStyle: {
    fillColor: '#5D4157',
    textColor: '#FFFFFF',
    shapeClass: 'org.xmind.ui.roundedrect',
    fontFamily: 'Microsoft YaHei',
    fontSize: 22
  },
  branchColors: [
    '#C2185B', '#E91E63', '#F06292', '#EC407A', '#AD1457', '#F48FB1', '#880E4F'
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
  backgroundColor: '#FFF5F5',
  topicOverrides: {
    'central-topic': { 'fill-color': '#5D4157', 'text-color': '#FFFFFF', 'font-size': 22, 'font-weight': 'bold' },
    'main-topic': { 'text-color': '#FFFFFF', 'font-size': 16, 'font-weight': 'bold' },
    'subtopic': { 'font-size': 14 }
  }
};
