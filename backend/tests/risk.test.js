const riskService = require('../risk/riskService');

async function testRisk() {
  console.log('Running: Risk Assessment Tests...');

  // Test case 1: High Risk (Exact Match + Court Injunction + High confidence)
  const match1 = { matchType: 'EXACT_SURVEY_AND_LOCATION' };
  const notice1 = { rawText: 'IN THE COURT OF THE CIVIL JUDGE. Public notice: Injunction order.', confidence: 0.95 };
  const risk1 = riskService.calculateRisk(match1, notice1);
  if (risk1.level !== 'HIGH' || risk1.score < 65) {
    throw new Error(`Expected HIGH risk level (score >= 65), got Level: ${risk1.level}, Score: ${risk1.score}`);
  }

  // Test case 2: Medium Risk (Survey Match only + General Notice)
  const match2 = { matchType: 'EXACT_SURVEY_ONLY' };
  const notice2 = { rawText: 'General property purchase inquiry for Survey 220.', confidence: 0.90 };
  const risk2 = riskService.calculateRisk(match2, notice2);
  if (risk2.level !== 'MEDIUM') {
    throw new Error(`Expected MEDIUM risk level, got Level: ${risk2.level}, Score: ${risk2.score}`);
  }

  // Test case 3: Low Risk (Location only + General Notice + lower confidence)
  const match3 = { matchType: 'LOCATION_ONLY' };
  const notice3 = { rawText: 'Local village news regarding weather patterns.', confidence: 0.70 };
  const risk3 = riskService.calculateRisk(match3, notice3);
  if (risk3.level !== 'LOW' || risk3.score > 35) {
    throw new Error(`Expected LOW risk level (score < 35), got Level: ${risk3.level}, Score: ${risk3.score}`);
  }

  console.log('✓ Risk Assessment tests passed successfully.');
}

module.exports = testRisk;
