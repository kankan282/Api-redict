const brain = require('brain.js');

class NeuralNetworkModel {
  constructor() {
    this.net = new brain.NeuralNetwork({
      hiddenLayers: [10, 8, 6],
      activation: 'sigmoid',
      learningRate: 0.01
    });
    
    this.isTrained = false;
  }

  train(features) {
    if (features.length < 20) {
      console.log('Not enough data for training');
      return false;
    }

    const trainingData = features.map(f => ({
      input: f.input,
      output: { prediction: f.output }
    }));

    this.net.train(trainingData, {
      iterations: 5000,
      errorThresh: 0.005,
      log: true,
      logPeriod: 100
    });

    this.isTrained = true;
    return true;
  }

  predict(input) {
    if (!this.isTrained) return 0.5;
    
    const output = this.net.run(input);
    return output.prediction;
  }
}

module.exports = NeuralNetworkModel;