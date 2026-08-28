class MockAIProvider {
  constructor() {
    this.name = 'MockAI';
  }

  async analyzeDispute(text) {
    const textLower = text.toLowerCase();

    // Check if the text matches our seeded samples first for 100% accurate simulation
    if (text.includes('104/A') && text.includes('Varthur')) {
      return {
        isDispute: true,
        summary: 'A public notice indicating that Apex Builders has entered an agreement to purchase 2 acres 15 guntas of land at Survey No. 104/A in Varthur Village. Objections are invited within 14 days.',
        confidence: 0.95,
        entities: [
          { type: 'SURVEY_NUMBER', value: '104/A' },
          { type: 'VILLAGE', value: 'Varthur' },
          { type: 'TALUK', value: 'East' },
          { type: 'DISTRICT', value: 'Bengaluru' },
          { type: 'STATE', value: 'Karnataka' },
          { type: 'COURT', value: 'CIVIL JUDGE (SENIOR DIVISION), BENGALURU RURAL' },
          { type: 'CASE_NUMBER', value: 'OS No: 405/2026' },
          { type: 'NOTICE_TYPE', value: 'PUBLIC NOTICE / PURCHASE AGREEMENT' },
          { type: 'PARTIES', value: 'Apex Builders' }
        ]
      };
    }

    if (text.includes('220') && text.includes('Whitefield')) {
      return {
        isDispute: true,
        summary: 'A government alert by the Revenue Department notifying that Survey No. 220 in Whitefield is classified as Tank Bed Area (Kere Angala). Encroachment and sale registration are strictly prohibited.',
        confidence: 0.98,
        entities: [
          { type: 'SURVEY_NUMBER', value: '220' },
          { type: 'VILLAGE', value: 'Whitefield' },
          { type: 'TALUK', value: 'East' },
          { type: 'DISTRICT', value: 'Bengaluru' },
          { type: 'STATE', value: 'Karnataka' },
          { type: 'AUTHORITY', value: 'Tahsildar' },
          { type: 'NOTICE_TYPE', value: 'PROHIBITION OF SALE / ENCROACHMENT ALERT' }
        ]
      };
    }

    if (text.includes('WEATHER REPORT') || text.includes('rainfall') || text.includes('clouds')) {
      return {
        isDispute: false,
        summary: 'Weather forecast detailing moderate to heavy rainfall in Bengaluru. No property or land dispute notices detected.',
        confidence: 0.99,
        entities: []
      };
    }

    // Dynamic Rule & Regex Engine for other custom files uploaded by the user
    const isDispute = textLower.includes('dispute') || 
                      textLower.includes('encroach') || 
                      textLower.includes('court') || 
                      textLower.includes('notice') || 
                      textLower.includes('survey no') || 
                      textLower.includes('sy no') || 
                      textLower.includes('objection') ||
                      textLower.includes('attachment') ||
                      textLower.includes('auction');

    if (!isDispute) {
      return {
        isDispute: false,
        summary: 'No property-related land dispute notice identified in the provided text.',
        confidence: 0.85,
        entities: []
      };
    }

    const entities = [];

    // Extract Survey Number
    const surveyRegex = /(?:survey\s*(?:no|number)|sy\s*(?:\.\s*)?no)\.?\s*([a-zA-Z0-9\/\-]+)/i;
    const surveyMatch = text.match(surveyRegex);
    if (surveyMatch && surveyMatch[1]) {
      const val = surveyMatch[1].trim();
      if (val && val.length < 15) {
        entities.push({ type: 'SURVEY_NUMBER', value: val });
      }
    }

    // Extract Village
    const villageRegex = /([A-Z][a-z]+)\s+Village/i;
    const villageMatch = text.match(villageRegex);
    if (villageMatch) {
      entities.push({ type: 'VILLAGE', value: villageMatch[1].trim() });
    }

    // Extract Taluk
    const talukRegex = /([A-Z][a-z]+)\s+Taluk/i;
    const talukMatch = text.match(talukRegex);
    if (talukMatch) {
      entities.push({ type: 'TALUK', value: talukMatch[1].trim() });
    }

    // Extract District
    const districtRegex = /([A-Z][a-z]+)\s+District/i;
    const districtMatch = text.match(districtRegex);
    if (districtMatch) {
      entities.push({ type: 'DISTRICT', value: districtMatch[1].trim() });
    }

    // Default state if not found
    entities.push({ type: 'STATE', value: 'Karnataka' });

    // Extract Court/Authority
    if (textLower.includes('court')) {
      const courtRegex = /(?:court\s+of\s+the|in\s+the\s+court\s+of\s+)([^,\n]+)/i;
      const courtMatch = text.match(courtRegex);
      if (courtMatch) {
        entities.push({ type: 'COURT', value: courtMatch[1].trim().toUpperCase() });
      } else {
        entities.push({ type: 'COURT', value: 'LOCAL CIVIL COURT' });
      }
    }

    return {
      isDispute: true,
      summary: `Automated analysis: Detected a potential land/property notice. References found for ${
        entities.find(e => e.type === 'SURVEY_NUMBER')?.value ? 'Survey No. ' + entities.find(e => e.type === 'SURVEY_NUMBER').value : 'unspecified survey number'
      } in ${entities.find(e => e.type === 'VILLAGE')?.value || 'local region'}.`,
      confidence: 0.78,
      entities
    };
  }
}

module.exports = MockAIProvider;
