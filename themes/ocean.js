module.exports = {
  name: 'ocean',
  displayName: 'Ocean',
  description: 'Blue spectrum — calm and business-ready',
  rootStyle: {
    fillColor: '#1B4F72',
    textColor: '#FFFFFF',
    shapeClass: 'org.xmind.ui.roundedrect',
    fontFamily: 'Microsoft YaHei',
    fontSize: 22
  },
  branchColors: [
    '#2471A3', '#2E86C1', '#1A5276', '#2980B9', '#5DADE2', '#3498DB', '#154360'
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
  backgroundColor: '#EBF5FB',
  topicOverrides: {
    'central-topic': { 'fill-color': '#1B4F72', 'text-color': '#FFFFFF', 'font-size': 22, 'font-weight': 'bold' },
    'main-topic': { 'text-color': '#FFFFFF', 'font-size': 16, 'font-weight': 'bold' },
    'subtopic': { 'font-size': 14 }
  }
};
