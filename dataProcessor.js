class DataProcessor {
  processResults(results) {
    return results.map(item => {
      const drawNumber = item.drawNumber || '';
      return {
        period: item.period || '',
        drawNumber: drawNumber,
        bigSmall: this.getBigSmall(drawNumber),
        oddEven: this.getOddEven(drawNumber),
        sum: this.getSum(drawNumber),
        lastDigit: this.getLastDigit(drawNumber),
        timestamp: item.drawTime || Date.now()
      };
    });
  }

  getBigSmall(number) {
    const num = parseInt(number) || 0;
    return num >= 5 ? 'BIG' : 'SMALL';
  }

  getOddEven(number) {
    const num = parseInt(number) || 0;
    return num % 2 === 0 ? 'EVEN' : 'ODD';
  }

  getSum(number) {
    const digits = number.toString().split('').map(Number);
    return digits.reduce((a, b) => a + b, 0);
  }

  getLastDigit(number) {
    const str = number.toString();
    return parseInt(str[str.length - 1]) || 0;
  }

  extractFeatures(results) {
    const features = [];
    for (let i = 10; i < results.length; i++) {
      const window = results.slice(i - 10, i);
      const target = results[i];
      
      features.push({
        input: this.createFeatureVector(window),
        output: target.bigSmall === 'BIG' ? 1 : 0
      });
    }
    return features;
  }

  createFeatureVector(window) {
    const vector = [];
    
    // Last 10 results patterns
    window.forEach(result => {
      vector.push(result.bigSmall === 'BIG' ? 1 : 0);
      vector.push(result.oddEven === 'ODD' ? 1 : 0);
      vector.push(result.sum / 10); // Normalize
      vector.push(result.lastDigit / 9); // Normalize
    });

    // Additional statistical features
    const bigCount = window.filter(r => r.bigSmall === 'BIG').length;
    const oddCount = window.filter(r => r.oddEven === 'ODD').length;
    
    vector.push(bigCount / 10);
    vector.push(oddCount / 10);
    vector.push(this.calculateStreak(window, 'BIG'));
    vector.push(this.calculateStreak(window, 'ODD'));

    return vector;
  }

  calculateStreak(window, type) {
    let streak = 0;
    for (let i = window.length - 1; i >= 0; i--) {
      if ((type === 'BIG' && window[i].bigSmall === 'BIG') ||
          (type === 'ODD' && window[i].oddEven === 'ODD')) {
        streak++;
      } else {
        break;
      }
    }
    return streak / 10; // Normalize
  }
}

module.exports = new DataProcessor();