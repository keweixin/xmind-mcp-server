module.exports = {
  name: 'spectrum',
  displayName: 'Spectrum',
  description: 'Rainbow branch colors on dark root — universal and vibrant',
  rootStyle: {
    fillColor: '#2D3436',
    textColor: '#FFFFFF',
    shapeClass: 'org.xmind.ui.roundedrect',
    fontFamily: 'Microsoft YaHei',
    fontSize: 22
  },
  branchColors: [
    '#E74C3C', '#E67E22', '#F1C40F', '#2ECC71',
    '#3498DB', '#9B59B6', '#1ABC9C', '#E91E63'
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
    'central-topic': {
      'shape-class': 'org.xmind.ui.roundedrect',
      'fill-color': '#2D3436',
      'text-color': '#FFFFFF',
      'font-size': 22,
      'font-weight': 'bold'
    },
    'main-topic': {
      'shape-class': 'org.xmind.ui.roundedrect',
      'text-color': '#FFFFFF',
      'font-size': 16,
      'font-weight': 'bold'
    },
    'subtopic': {
      'shape-class': 'org.xmind.ui.roundedrect',
      'font-size': 14
    }
  }
};
