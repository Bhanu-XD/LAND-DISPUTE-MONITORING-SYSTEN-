const { GoogleGenerativeAI } = require('@google/generative-ai');

class GeminiAIProvider {
  constructor(apiKey) {
    this.name = 'GeminiAI';
    this.apiKey = apiKey || process.env.GEMINI_API_KEY;
    if (this.apiKey) {
      this.genAI = new GoogleGenerativeAI(this.apiKey);
    }
  }

  async analyzeDispute(text) {
    if (!this.genAI) {
      throw new Error('Gemini API key is not configured.');
    }

    try {
      const model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const prompt = `
        You are an expert Indian land dispute analyst. Analyze the following newspaper clipping text.
        Extract any land-dispute, encroachment notice, court notice, survey-number dispute, or property attachment details.
        
        Respond ONLY with a valid raw JSON object matching the following structure. Do NOT wrap your response in markdown code blocks like \`\`\`json. Just output raw valid JSON text:
        {
          "isDispute": true/false,
          "summary": "Concise summary of the notice in 2-3 sentences.",
          "confidence": 0.85,
          "entities": [
            { "type": "SURVEY_NUMBER" | "VILLAGE" | "TALUK" | "DISTRICT" | "STATE" | "COURT" | "CASE_NUMBER" | "AUTHORITY" | "NOTICE_TYPE" | "PARTIES", "value": "Extracted value" }
          ]
        }
        
        Text content:
        "${text}"
      `;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text().trim();
      
      // Sanitizing markdown wraps if the model ignores instruction
      let cleanJson = responseText;
      if (cleanJson.startsWith('```')) {
        const matches = cleanJson.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
        if (matches && matches[1]) {
          cleanJson = matches[1];
        }
      }
      
      return JSON.parse(cleanJson.trim());
    } catch (error) {
      console.error('Gemini API query failed:', error);
      throw new Error('Gemini API analysis failed: ' + error.message);
    }
  }
}

module.exports = GeminiAIProvider;
