class PatternAnalyzer {
  constructor() {
    this.patterns = new Map();
  }

  analyze(history) {
    const predictions = [];
    
    for (let i = 0; i < history.length - 1; i++) {
      const pattern = this.extractPattern(history.slice(i, i + 5));
      const next = history[i + 1];
      
      if (next) {
        if (!this.patterns.has(pattern)) {
          this.patterns.set(pattern, { big: 0, small: 0 });
        }
        
        const patternData = this.patterns.get(pattern);
        if (next.bigSmall === 'BIG') {
          patternData.big++;
        } else {
          patternData.small++;
        }
      }
    }
    
    return this;
  }

  extractPattern(window) {
    return window.map(r => 
      r.bigSmall === 'BIG' ? 'B' : 'S'
    ).join('');
  }

  predict(currentWindow) {
    const pattern = this.extractPattern(currentWindow);
    const data = this.patterns.get(pattern);
    
    if (!data) return 0.5; // Neutral if pattern not seen
    
    const total = data.big + data.small;
    return data.big / total;
  }
}

module.exports = PatternAnalyzer;