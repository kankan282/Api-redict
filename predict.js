const express = require('express');
const router = express.Router();
const DataFetcher = require('../utils/fetchData');
const DataProcessor = require('../utils/dataProcessor');
const PatternAnalyzer = require('../models/patternAnalyzer');
const NeuralNetworkModel = require('../models/neuralNetwork');
const LSTMModel = require('../models/lstmModel');
const EnsembleModel = require('../models/ensembleModel');
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

// Initialize models
let patternAnalyzer = new PatternAnalyzer();
let neuralNetwork = new NeuralNetworkModel();
let lstmModel = new LSTMModel();
let ensembleModel = new EnsembleModel();
let isModelsTrained = false;

async function initializeModels() {
  try {
    console.log('Initializing ML models...');
    
    // Fetch historical data
    const historicalData = await DataFetcher.fetchHistoricalData(200);
    if (historicalData.length < 50) {
      console.log('Insufficient historical data');
      return false;
    }

    const processedData = DataProcessor.processResults(historicalData);
    const features = DataProcessor.extractFeatures(processedData);

    // Train Pattern Analyzer
    patternAnalyzer.analyze(processedData.slice(-100));

    // Train Neural Network
    neuralNetwork.train(features);

    // Train LSTM
    await lstmModel.buildModel([10, 8]);
    await lstmModel.train(features, 30);

    // Setup Ensemble Model
    ensembleModel.addModel({ predict: (input) => patternAnalyzer.predict(input) }, 0.2);
    ensembleModel.addModel({ predict: (input) => neuralNetwork.predict(input) }, 0.3);
    ensembleModel.addModel({ predict: (input) => lstmModel.predict(input) }, 0.5);

    isModelsTrained = true;
    console.log('All models trained successfully');
    return true;
  } catch (error) {
    console.error('Model initialization error:', error);
    return false;
  }
}

// Initialize models on startup
initializeModels();

// Prediction endpoint
router.get('/', async (req, res) => {
  try {
    const cacheKey = 'prediction_result';
    const cachedResult = cache.get(cacheKey);
    
    if (cachedResult) {
      return res.json(cachedResult);
    }

    // Fetch latest data
    const historicalData = await DataFetcher.fetchHistoricalData(150);
    if (historicalData.length < 50) {
      return res.status(503).json({ error: 'Insufficient data' });
    }

    const processedData = DataProcessor.processResults(historicalData);
    const latestData = processedData.slice(-20);
    
    if (!isModelsTrained) {
      await initializeModels();
    }

    // Get ensemble prediction
    const lastWindow = processedData.slice(-11, -1);
    const featureVector = DataProcessor.createFeatureVector(lastWindow);
    const probability = ensembleModel.predict(featureVector);
    const prediction = ensembleModel.getPredictionCategory(probability);

    // Get latest actual result
    const latestResult = processedData[processedData.length - 1];
    const secondLatestResult = processedData[processedData.length - 2];

    // Check if last prediction was correct
    let lastPredictionStatus = 'NO_PREVIOUS_PREDICTION';
    if (cache.get('last_prediction')) {
      const lastPred = cache.get('last_prediction');
      if (secondLatestResult && lastPred.prediction === secondLatestResult.bigSmall) {
        lastPredictionStatus = 'WIN';
      } else {
        lastPredictionStatus = 'LOSS';
      }
    }

    // Prepare response
    const result = {
      timestamp: new Date().toISOString(),
      period: latestResult?.period || 'N/A',
      lastResult: latestResult ? {
        number: latestResult.drawNumber,
        bigSmall: latestResult.bigSmall,
        oddEven: latestResult.oddEven,
        sum: latestResult.sum
      } : null,
      prediction: {
        value: prediction.prediction,
        confidence: Math.round(prediction.confidence * 100),
        probability: probability,
        type: prediction.type,
        nextPeriod: (parseInt(latestResult?.period || '0') + 1).toString()
      },
      modelStats: {
        totalModels: 3,
        status: isModelsTrained ? 'TRAINED' : 'TRAINING',
        lastTraining: new Date().toISOString()
      },
      previousPrediction: {
        status: lastPredictionStatus,
        message: lastPredictionStatus === 'WIN' 
          ? '🎉 Congratulations! Last prediction was correct!' 
          : lastPredictionStatus === 'LOSS' 
          ? '😢 Last prediction was incorrect. Trying again...'
          : 'No previous prediction available'
      },
      recommendation: prediction.confidence > 0.7 
        ? `STRONG ${prediction.prediction} prediction with ${Math.round(prediction.confidence * 100)}% confidence`
        : `MODERATE ${prediction.prediction} prediction with ${Math.round(prediction.confidence * 100)}% confidence`
    };

    // Cache the result
    cache.set(cacheKey, result, 30); // Cache for 30 seconds
    cache.set('last_prediction', { 
      prediction: prediction.prediction, 
      period: latestResult?.period 
    }, 300);

    // Update models with new data
    if (latestData.length >= 20) {
      setTimeout(async () => {
        patternAnalyzer.analyze(latestData.slice(-50));
      }, 0);
    }

    res.json(result);
  } catch (error) {
    console.error('Prediction error:', error);
    res.status(500).json({ 
      error: 'Prediction failed', 
      message: error.message,
      fallback: {
        prediction: Math.random() > 0.5 ? 'BIG' : 'SMALL',
        confidence: 50,
        note: 'Using fallback prediction due to system error'
      }
    });
  }
});

// Force model retraining
router.post('/retrain', async (req, res) => {
  try {
    isModelsTrained = false;
    const success = await initializeModels();
    
    if (success) {
      res.json({ 
        status: 'success', 
        message: 'Models retrained successfully',
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(500).json({ 
        status: 'error', 
        message: 'Retraining failed' 
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;