class MatchingService {
  /**
   * Compares extracted dispute entities against a list of monitored properties.
   * @param {Array} entities - Extracted entities [{type, value}]
   * @param {Array} properties - Monitored properties from DB
   * @returns {Array} List of matches with property details, match types, confidence, and reasons
   */
  match(entities, properties) {
    const matches = [];
    
    const surveyEntity = entities.find(e => e.type === 'SURVEY_NUMBER')?.value;
    const villageEntity = entities.find(e => e.type === 'VILLAGE')?.value;
    const talukEntity = entities.find(e => e.type === 'TALUK')?.value;
    const districtEntity = entities.find(e => e.type === 'DISTRICT')?.value;

    if (!surveyEntity && !villageEntity) {
      return matches;
    }

    const normalize = (str) => {
      if (!str) return '';
      return str.toString().toLowerCase().replace(/[\s\-\/\,\.]/g, '');
    };

    const normSurvey = normalize(surveyEntity);
    const normVillage = normalize(villageEntity);
    const normTaluk = normalize(talukEntity);
    const normDistrict = normalize(districtEntity);

    for (const prop of properties) {
      const normPropSurvey = normalize(prop.survey_number);
      const normPropVillage = normalize(prop.village);
      const normPropTaluk = normalize(prop.taluk);
      const normPropDistrict = normalize(prop.district);

      let score = 0;
      let reasons = [];
      let matchType = 'FUZZY_MATCH';

      // 1. Survey Number Matching (Major Weight)
      if (normSurvey && normPropSurvey) {
        if (normSurvey === normPropSurvey) {
          score += 0.6;
          reasons.push(`Exact Survey Number Match ('${surveyEntity}')`);
        } else if (normSurvey.includes(normPropSurvey) || normPropSurvey.includes(normSurvey)) {
          score += 0.3;
          reasons.push(`Partial Survey Number Match ('${surveyEntity}' vs '${prop.survey_number}')`);
        }
      }

      // 2. Village Matching (Secondary Weight)
      if (normVillage && normPropVillage) {
        if (normVillage === normPropVillage) {
          score += 0.3;
          reasons.push(`Exact Village Match ('${villageEntity}')`);
        } else if (normVillage.includes(normPropVillage) || normPropVillage.includes(normVillage)) {
          score += 0.15;
          reasons.push(`Partial Village Match ('${villageEntity}')`);
        }
      }

      // 3. Taluk / District Context Matching
      if (normTaluk && normPropTaluk && normTaluk === normPropTaluk) {
        score += 0.05;
        reasons.push('Taluk match');
      }
      if (normDistrict && normPropDistrict && normDistrict === normPropDistrict) {
        score += 0.05;
        reasons.push('District match');
      }

      // Decide if the match meets the threshold (0.3 or greater)
      if (score >= 0.3) {
        if (normSurvey === normPropSurvey && normVillage === normPropVillage) {
          matchType = 'EXACT_SURVEY_AND_LOCATION';
        } else if (normSurvey === normPropSurvey) {
          matchType = 'EXACT_SURVEY_ONLY';
        } else {
          matchType = 'LOCATION_ONLY';
        }

        matches.push({
          property: prop,
          matchType,
          confidence: Math.min(score, 1.0),
          reasons
        });
      }
    }

    return matches;
  }
}

module.exports = new MatchingService();
