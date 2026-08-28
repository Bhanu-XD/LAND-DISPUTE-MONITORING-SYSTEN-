class OCRService {
  constructor(provider) {
    if (!provider) {
      throw new Error('OCR provider must be specified');
    }
    this.provider = provider;
  }

  /**
   * Extract text from a newspaper page image/PDF
   * @param {string} imagePath - Path to newspaper page
   * @returns {Promise<{text: string, confidence: number}>}
   */
  async extractText(imagePath) {
    return this.provider.extractText(imagePath);
  }

  /**
   * Extract text along with bounding box/layout coordinates
   * @param {string} imagePath - Path to newspaper page
   * @returns {Promise<{text: string, layout: Array, confidence: number}>}
   */
  async extractLayout(imagePath) {
    return this.provider.extractLayout(imagePath);
  }
}

module.exports = OCRService;
