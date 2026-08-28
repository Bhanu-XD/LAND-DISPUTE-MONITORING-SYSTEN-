class TesseractOCRProvider {
  constructor() {
    this.name = 'TesseractOCR';
  }

  async extractText(imagePath) {
    // In a real environment, you would use a library like 'node-tesseract-ocr' or 'tesseract.js'.
    // const tesseract = require('tesseract.js');
    // const result = await tesseract.recognize(imagePath, 'eng');
    // return { text: result.data.text, confidence: result.data.confidence / 100 };
    throw new Error('Tesseract OCR engine is not installed or configured on the host system.');
  }

  async extractLayout(imagePath) {
    throw new Error('Tesseract layout extraction is not implemented in this environment.');
  }
}

module.exports = TesseractOCRProvider;
