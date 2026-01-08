const axios = require('axios');

class DataFetcher {
  constructor() {
    this.baseURL = 'https://draw.ar-lottery01.com/WinGo/WinGo_1M/GetHistoryIssuePage.json';
  }

  async fetchHistoricalData(limit = 100) {
    try {
      const response = await axios.get(this.baseURL, {
        params: {
          pageSize: limit,
          pageNo: 1
        },
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      if (response.data && response.data.list) {
        return response.data.list.reverse(); // Reverse to get chronological order
      }
      return [];
    } catch (error) {
      console.error('Error fetching data:', error.message);
      return [];
    }
  }

  async fetchLatestResult() {
    try {
      const data = await this.fetchHistoricalData(1);
      return data[0] || null;
    } catch (error) {
      console.error('Error fetching latest result:', error);
      return null;
    }
  }
}

module.exports = new DataFetcher();