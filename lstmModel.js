const tf = require('@tensorflow/tfjs-node');

class LSTMModel {
  constructor() {
    this.model = null;
    this.isTrained = false;
  }

  async buildModel(inputShape) {
    this.model = tf.sequential();
    
    this.model.add(tf.layers.lstm({
      units: 32,
      returnSequences: true,
      inputShape: inputShape
    }));
    
    this.model.add(tf.layers.dropout({ rate: 0.2 }));
    
    this.model.add(tf.layers.lstm({
      units: 16,
      returnSequences: false
    }));
    
    this.model.add(tf.layers.dense({ units: 8, activation: 'relu' }));
    this.model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));
    
    this.model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'binaryCrossentropy',
      metrics: ['accuracy']
    });
  }

  async train(features, epochs = 50) {
    if (features.length < 50) {
      console.log('Insufficient data for LSTM training');
      return;
    }

    const xs = [];
    const ys = [];
    
    features.forEach(f => {
      xs.push(f.input);
      ys.push(f.output);
    });

    const xsTensor = tf.tensor3d(xs, [xs.length, 10, 8]);
    const ysTensor = tf.tensor2d(ys, [ys.length, 1]);

    await this.model.fit(xsTensor, ysTensor, {
      epochs: epochs,
      batchSize: 8,
      validationSplit: 0.2,
      verbose: 0
    });

    this.isTrained = true;
  }

  predict(input) {
    if (!this.isTrained || !this.model) return 0.5;
    
    const inputTensor = tf.tensor3d([input], [1, 10, 8]);
    const prediction = this.model.predict(inputTensor);
    return prediction.dataSync()[0];
  }
}

module.exports = LSTMModel;