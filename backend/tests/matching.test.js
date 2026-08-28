const matchingService = require('../matching/matchingService');

async function testMatching() {
  console.log('Running: Property Matching Tests...');

  const monitoredProperties = [
    { id: 1, survey_number: '104/A', village: 'Varthur', taluk: 'East', district: 'Bengaluru', state: 'Karnataka' },
    { id: 2, survey_number: '220', village: 'Whitefield', taluk: 'East', district: 'Bengaluru', state: 'Karnataka' }
  ];

  // Test case 1: Exact Match (Survey 104/A in Varthur village)
  const entities1 = [
    { type: 'SURVEY_NUMBER', value: '104/A' },
    { type: 'VILLAGE', value: 'Varthur' }
  ];
  const res1 = matchingService.match(entities1, monitoredProperties);
  if (res1.length !== 1) {
    throw new Error(`Expected exactly 1 match, found ${res1.length}`);
  }
  if (res1[0].matchType !== 'EXACT_SURVEY_AND_LOCATION') {
    throw new Error(`Expected EXACT_SURVEY_AND_LOCATION match, got ${res1[0].matchType}`);
  }
  if (res1[0].confidence < 0.8) {
    throw new Error('Expected high confidence score for exact survey and location match');
  }

  // Test case 2: Location Only (Same village, different survey number)
  const entities2 = [
    { type: 'SURVEY_NUMBER', value: '999' },
    { type: 'VILLAGE', value: 'Whitefield' }
  ];
  const res2 = matchingService.match(entities2, monitoredProperties);
  if (res2.length !== 1 || res2[0].matchType !== 'LOCATION_ONLY') {
    throw new Error(`Expected location-only match, got matches: ${JSON.stringify(res2)}`);
  }

  // Test case 3: Survey number matches but different location
  const entities3 = [
    { type: 'SURVEY_NUMBER', value: '220' },
    { type: 'VILLAGE', value: 'Hebbal' }
  ];
  const res3 = matchingService.match(entities3, monitoredProperties);
  if (res3.length !== 1 || res3[0].matchType !== 'EXACT_SURVEY_ONLY') {
    throw new Error('Expected survey-only match when village does not match');
  }

  console.log('✓ Property Matching tests passed successfully.');
}

module.exports = testMatching;
