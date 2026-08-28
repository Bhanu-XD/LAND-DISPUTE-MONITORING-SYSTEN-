class AIService {
  constructor(provider) {
    if (!provider) {
      throw new Error('AI provider must be specified');
    }
    this.provider = provider;
  }

  /**
   * Analyze newspaper page text for land dispute notices
   * @param {string} text - OCR text content
   * @returns {Promise<{
   *   isDispute: boolean,
   *   summary: string,
   *   confidence: number,
   *   entities: Array<{type: string, value: string}>
   * }>}
   */
  async analyzeDispute(text) {
    return this.provider.analyzeDispute(text);
  }
}

module.exports = AIService;
