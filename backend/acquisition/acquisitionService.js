const { run, query, get } = require('../db');
const { ocrService, aiService } = require('../config');
const matchingService = require('../matching/matchingService');
const riskService = require('../risk/riskService');
const notificationService = require('../notifications/notificationService');

class AcquisitionService {
  /**
   * Ingests a newspaper page into the system and coordinates the pipeline
   * @param {Object} editionData - { publicationName, editionName, publishDate, language, source }
   * @param {number} pageNumber - Page number
   * @param {string} imagePath - File path of the newspaper page
   * @returns {Promise<Object>} Processed metadata and match results
   */
  async ingestNewspaperPage(editionData, pageNumber, imagePath) {
    const timestamp = new Date().toISOString();
    
    // 1. Create or find newspaper edition
    let edition = await get(`
      SELECT id FROM newspaper_editions 
      WHERE publication_name = ? AND edition_name = ? AND publish_date = ?
    `, [editionData.publicationName, editionData.editionName, editionData.publishDate]);
    
    let editionId;
    if (edition) {
      editionId = edition.id;
    } else {
      const res = await run(`
        INSERT INTO newspaper_editions (publication_name, edition_name, publish_date, language, source, ingested_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        editionData.publicationName,
        editionData.editionName,
        editionData.publishDate,
        editionData.language || 'English',
        editionData.source || 'Authorized Ingestion',
        timestamp
      ]);
      editionId = res.id;
    }

    // 2. Save Newspaper Page
    const pageRes = await run(`
      INSERT INTO newspaper_pages (edition_id, page_number, image_path)
      VALUES (?, ?, ?)
    `, [editionId, pageNumber, imagePath]);
    const pageId = pageRes.id;

    console.log(`[AcquisitionService] Newspaper page saved (Page ID: ${pageId})`);

    // 3. Extract Text via OCR
    console.log(`[AcquisitionService] Triggering OCR for page: ${imagePath}`);
    const ocrResult = await ocrService.extractLayout(imagePath);
    console.log(`[AcquisitionService] OCR completed. Extracted ${ocrResult.text.length} characters.`);

    // 4. Analyze via AI/NLP
    console.log(`[AcquisitionService] Triggering AI classification & entity extraction...`);
    const aiResult = await aiService.analyzeDispute(ocrResult.text);
    console.log(`[AcquisitionService] AI analysis completed. isDispute: ${aiResult.isDispute}`);

    // 5. Save Dispute Notice
    const isDisputeVal = aiResult.isDispute ? 1 : 0;
    const noticeRes = await run(`
      INSERT INTO dispute_notices (page_id, raw_ocr_text, is_dispute, summary, confidence, risk_level, risk_score, created_at)
      VALUES (?, ?, ?, ?, ?, 'LOW', 0, ?)
    `, [
      pageId,
      ocrResult.text,
      isDisputeVal,
      aiResult.summary,
      aiResult.confidence,
      timestamp
    ]);
    const disputeNoticeId = noticeRes.id;

    // Save Extracted Entities
    if (aiResult.entities && aiResult.entities.length > 0) {
      for (const entity of aiResult.entities) {
        await run(`
          INSERT INTO extracted_entities (dispute_notice_id, entity_type, entity_value)
          VALUES (?, ?, ?)
        `, [disputeNoticeId, entity.type, entity.value]);
      }
    }

    const matches = [];

    // 6. Property Matching and Alerting
    if (aiResult.isDispute) {
      // Get all monitored properties
      const properties = await query('SELECT * FROM monitored_properties');
      
      // Perform match check
      const matchedResults = matchingService.match(aiResult.entities, properties);
      console.log(`[AcquisitionService] Matching completed. Found ${matchedResults.length} client matches.`);

      let maxRiskScore = 0;
      let maxRiskLevel = 'LOW';

      for (const match of matchedResults) {
        // Calculate priority risk score
        const risk = riskService.calculateRisk(match, {
          rawText: ocrResult.text,
          summary: aiResult.summary,
          confidence: aiResult.confidence
        });

        if (risk.score > maxRiskScore) {
          maxRiskScore = risk.score;
          maxRiskLevel = risk.level;
        }

        // Save Property Match
        const matchRes = await run(`
          INSERT INTO property_matches (dispute_notice_id, property_id, match_type, match_confidence)
          VALUES (?, ?, ?, ?)
        `, [disputeNoticeId, match.property.id, match.matchType, match.confidence]);
        const propertyMatchId = matchRes.id;

        // Dispatch alerts
        await notificationService.notifyClient(
          match.property.client_id,
          propertyMatchId,
          risk.level,
          match.property.survey_number,
          match.property.village
        );

        matches.push({
          propertyId: match.property.id,
          clientId: match.property.client_id,
          matchType: match.matchType,
          confidence: match.confidence,
          riskScore: risk.score,
          riskLevel: risk.level
        });
      }

      // Update Dispute Notice with max risk/priority metrics
      if (matchedResults.length > 0) {
        await run(`
          UPDATE dispute_notices 
          SET risk_level = ?, risk_score = ? 
          WHERE id = ?
        `, [maxRiskLevel, maxRiskScore, disputeNoticeId]);
      }
    }

    // Save Ingestion Log
    await run(`
      INSERT INTO audit_logs (action, details, timestamp)
      VALUES (?, ?, ?)
    `, [
      'INGESTION_PIPELINE',
      `Edition: ${editionData.publicationName}, Page: ${pageNumber}, Matches Found: ${matches.length}`,
      timestamp
    ]);

    return {
      success: true,
      pageId,
      disputeNoticeId,
      isDispute: aiResult.isDispute,
      summary: aiResult.summary,
      matches
    };
  }
}

module.exports = new AcquisitionService();
