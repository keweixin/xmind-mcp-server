module.exports = {
  name: 'professional',
  displayName: 'Professional',
  description: 'Corporate blues — formal and business-appropriate',
  rootStyle: {
    fillColor: '#2C3E50',
    textColor: '#FFFFFF',
    shapeClass: 'org.xmind.ui.roundedrect',
    fontFamily: 'Microsoft YaHei',
    fontSize: 22
  },
  branchColors: [
    '#2C3E50', '#34495E', '#1A252F', '#4A6FA5', '#3B5998', '#5B7DB1'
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
  backgroundColor: '#FAFAFA',
  topicOverrides: {
    'central-topic': { 'fill-color': '#2C3E50', 'text-color': '#FFFFFF', 'font-size': 22, 'font-weight': 'bold' },
    'main-topic': { 'text-color': '#FFFFFF', 'font-size': 16, 'font-weight': 'bold' },
    'subtopic': { 'font-size': 14 }
  }
};
