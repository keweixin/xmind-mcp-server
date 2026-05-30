module.exports = {
  name: 'snowy-mountain',
  displayName: 'Snowy Mountain',
  description: 'Cool blues and whites — clean and academic',
  rootStyle: {
    fillColor: '#2C3E50',
    textColor: '#FFFFFF',
    shapeClass: 'org.xmind.ui.roundedrect',
    fontFamily: 'Microsoft YaHei',
    fontSize: 22
  },
  branchColors: [
    '#2980B9', '#3498DB', '#1ABC9C', '#16A085', '#5DADE2', '#48C9B0'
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
    'central-topic': { 'fill-color': '#2C3E50', 'text-color': '#FFFFFF', 'font-size': 22, 'font-weight': 'bold' },
    'main-topic': { 'text-color': '#FFFFFF', 'font-size': 16, 'font-weight': 'bold' },
    'subtopic': { 'font-size': 14 }
  }
};
