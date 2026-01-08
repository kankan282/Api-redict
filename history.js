const express = require('express');
const router = express.Router();
const DataFetcher = require('../utils/fetchData');
const DataProcessor = require('../utils/dataProcessor');
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 300 });

router.get('/', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const cacheKey = `history_${limit}`;
    
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    const historicalData = await DataFetcher.fetchHistoricalData(limit);
    const processedData = DataProcessor.processResults(historicalData);

    // Calculate statistics
    const stats = {
      totalResults: processedData.length,
      bigCount: processedData.filter(d => d.bigSmall === 'BIG').length,
      smallCount: processedData.filter(d => d.bigSmall === 'SMALL').length,
      oddCount: processedData.filter(d => d.oddEven === 'ODD').length,
      evenCount: processedData.filter(d => d.oddEven === 'EVEN').length,
      averageSum: processedData.reduce((sum, d) => sum + d.sum, 0) / processedData.length,
      lastUpdated: new Date().toISOString()
    };

    const response = {
      status: 'success',
      count: processedData.length,
      statistics: stats,
      results: processedData.reverse(), // Most recent first
      request: {
        limit: limit,
        timestamp: new Date().toISOString()
      }
    };

    cache.set(cacheKey, response);
    res.json(response);
  } catch (error) {
    console.error('History fetch error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch history', 
      message: error.message 
    });
  }
});

module.exports = router;