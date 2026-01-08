class EnsembleModel {
  constructor() {
    this.models = [];
    this.weights = [];
  }

  addModel(model, weight = 1.0) {
    this.models.push(model);
    this.weights.push(weight);
  }

  predict(input) {
    if (this.models.length === 0) return 0.5;

    let weightedSum = 0;
    let totalWeight = 0;

    this.models.forEach((model, index) => {
      try {
        const prediction = model.predict(input);
        weightedSum += prediction * this.weights[index];
        totalWeight += this.weights[index];
      } catch (error) {
        console.error('Model prediction error:', error);
      }
    });

    return totalWeight > 0 ? weightedSum / totalWeight : 0.5;
  }

  getPredictionCategory(probability, threshold = 0.6) {
    if (probability > threshold) {
      return { prediction: 'BIG', confidence: probability, type: 'HIGH_CONFIDENCE' };
    } else if (probability < (1 - threshold)) {
      return { prediction: 'SMALL', confidence: 1 - probability, type: 'HIGH_CONFIDENCE' };
    } else {
      const adjustedProb = probability > 0.5 ? probability : 1 - probability;
      return { 
        prediction: probability > 0.5 ? 'BIG' : 'SMALL', 
        confidence: adjustedProb, 
        type: 'MEDIUM_CONFIDENCE' 
      };
    }
  }
}

module.exports = EnsembleModel;