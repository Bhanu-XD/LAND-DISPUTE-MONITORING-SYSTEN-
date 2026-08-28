class RiskService {
  /**
   * Calculate the risk priority level of a matched notice.
   * @param {Object} match - The property match record { property, matchType, confidence, reasons }
   * @param {Object} notice - The parsed dispute notice { rawText, summary, confidence }
   * @returns {{score: number, level: string, factors: Array<string>}}
   */
  calculateRisk(match, notice) {
    let score = 0;
    const factors = [];
    
    // 1. Base Score based on Match Type
    switch (match.matchType) {
      case 'EXACT_SURVEY_AND_LOCATION':
        score += 55;
        factors.push('Match Type: Exact Survey Number and Location Village Match (+55)');
        break;
      case 'EXACT_SURVEY_ONLY':
        score += 40;
        factors.push('Match Type: Exact Survey Number matched, location differs (+40)');
        break;
      case 'LOCATION_ONLY':
        score += 25;
        factors.push('Match Type: Location Match (Village/Taluk) only (+25)');
        break;
      default:
        score += 15;
        factors.push('Match Type: Fuzzy match (+15)');
    }

    // 2. Add points for Notice Severity / Keywords
    const textLower = (notice.rawText || '').toLowerCase();
    
    if (textLower.includes('court') || textLower.includes('injunction') || textLower.includes('suit') || textLower.includes('case')) {
      score += 25;
      factors.push('Severity: Court/Judiciary involvement detected (+25)');
    } else if (textLower.includes('prohib') || textLower.includes('encroach') || textLower.includes('tahsildar') || textLower.includes('government')) {
      score += 20;
      factors.push('Severity: Government authority or sale prohibition notice (+20)');
    } else if (textLower.includes('auction') || textLower.includes('sale') || textLower.includes('mortgage')) {
      score += 15;
      factors.push('Severity: Property transaction/auction notice (+15)');
    } else {
      score += 5;
      factors.push('Severity: General claim notice (+5)');
    }

    // 3. Weight by AI Extraction Confidence
    const aiConfidence = notice.confidence || 1.0;
    score = Math.round(score * aiConfidence);
    factors.push(`Confidence Adjustment: Weighted by AI extraction confidence of ${(aiConfidence * 100).toFixed(0)}%`);

    // Ensure score bounds
    score = Math.max(0, Math.min(100, score));

    // 4. Map score to High, Medium, Low
    let level = 'LOW';
    if (score >= 65) {
      level = 'HIGH';
    } else if (score >= 35) {
      level = 'MEDIUM';
    }

    return {
      score,
      level,
      factors
    };
  }
}

module.exports = new RiskService();
