module.exports = {
  name: 'forest',
  displayName: 'Forest',
  description: 'Greens and earth tones — natural and educational',
  rootStyle: {
    fillColor: '#1E4D2B',
    textColor: '#FFFFFF',
    shapeClass: 'org.xmind.ui.roundedrect',
    fontFamily: 'Microsoft YaHei',
    fontSize: 22
  },
  branchColors: [
    '#27AE60', '#2ECC71', '#1D8348', '#229954', '#52BE80', '#196F3D', '#45B39D'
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
  backgroundColor: '#F0F5F0',
  topicOverrides: {
    'central-topic': { 'fill-color': '#1E4D2B', 'text-color': '#FFFFFF', 'font-size': 22, 'font-weight': 'bold' },
    'main-topic': { 'text-color': '#FFFFFF', 'font-size': 16, 'font-weight': 'bold' },
    'subtopic': { 'font-size': 14 }
  }
};
