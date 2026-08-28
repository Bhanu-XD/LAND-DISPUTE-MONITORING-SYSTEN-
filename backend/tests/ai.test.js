const AIService = require('../ai/interface');
const MockAIProvider = require('../ai/mockProvider');

async function testAI() {
  console.log('Running: AI/NLP Service Tests...');
  const ai = new AIService(new MockAIProvider());

  // Test 1: Varthur court notice (Should classify as dispute and extract details)
  const courtText = `OS No: 405/2026. Schedule Property: Survey No. 104/A situated at Varthur Village, Bengaluru East Taluk. Apex Builders dispute notice.`;
  const res1 = await ai.analyzeDispute(courtText);

  if (!res1.isDispute) {
    throw new Error('Court notice text should be classified as a land dispute notice');
  }
  if (!res1.summary) {
    throw new Error('Dispute notice should contain an AI-generated summary');
  }
  
  const hasSurvey = res1.entities.some(e => e.type === 'SURVEY_NUMBER' && e.value === '104/A');
  const hasVillage = res1.entities.some(e => e.type === 'VILLAGE' && e.value === 'Varthur');
  if (!hasSurvey || !hasVillage) {
    throw new Error('AI failed to extract survey number 104/A or Varthur village');
  }

  // Test 2: Irrelevant weather news (Should classify as NOT a dispute)
  const weatherText = `Rainfall in Bengaluru. It will rain today with clouds. Temperature is 24 C.`;
  const res2 = await ai.analyzeDispute(weatherText);
  if (res2.isDispute) {
    throw new Error('Weather text should NOT be classified as a land dispute notice');
  }
  if (res2.entities.length > 0) {
    throw new Error('Weather text should not have extracted property entities');
  }

  // Test 3: Dynamic fallback parser
  const customText = `This is a court announcement of survey number 72/C in Begur Village. Objections are requested.`;
  const res3 = await ai.analyzeDispute(customText);
  if (!res3.isDispute) {
    throw new Error('Dynamic text with survey number and village should be classified as dispute');
  }
  const customSurvey = res3.entities.find(e => e.type === 'SURVEY_NUMBER');
  const customVillage = res3.entities.find(e => e.type === 'VILLAGE');
  if (!customSurvey || customSurvey.value !== '72/C') {
    throw new Error(`Dynamic parser failed to extract Survey Number '72/C', got: ${customSurvey ? customSurvey.value : 'none'}`);
  }
  if (!customVillage || customVillage.value !== 'Begur') {
    throw new Error(`Dynamic parser failed to extract Village 'Begur', got: ${customVillage ? customVillage.value : 'none'}`);
  }

  console.log('✓ AI Service tests passed successfully.');
}

module.exports = testAI;
