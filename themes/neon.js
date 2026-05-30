module.exports = {
  name: 'neon',
  displayName: 'Neon',
  description: 'Bright neon colors on dark background — tech and futuristic',
  rootStyle: {
    fillColor: '#0D0D0D',
    textColor: '#00FF88',
    shapeClass: 'org.xmind.ui.roundedrect',
    fontFamily: 'Microsoft YaHei',
    fontSize: 22
  },
  branchColors: [
    '#FF006E', '#00F5D4', '#FEE440', '#9B5DE5', '#00BBF9', '#F15BB5', '#00FF88'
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
  backgroundColor: '#1A1A1A',
  topicOverrides: {
    'central-topic': { 'fill-color': '#0D0D0D', 'text-color': '#00FF88', 'font-size': 22, 'font-weight': 'bold' },
    'main-topic': { 'text-color': '#FFFFFF', 'font-size': 16, 'font-weight': 'bold' },
    'subtopic': { 'font-size': 14 }
  }
};
