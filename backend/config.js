require('dotenv').config();

const OCRService = require('./ocr/interface');
const MockOCRProvider = require('./ocr/mockProvider');
const TesseractOCRProvider = require('./ocr/tesseractProvider');

const AIService = require('./ai/interface');
const MockAIProvider = require('./ai/mockProvider');
const GeminiAIProvider = require('./ai/geminiProvider');

// Select OCR Provider
const useTesseract = process.env.OCR_PROVIDER === 'TESSERACT';
const ocrProvider = useTesseract ? new TesseractOCRProvider() : new MockOCRProvider();
const ocrService = new OCRService(ocrProvider);

// Select AI Provider
const hasGeminiKey = !!(process.env.GEMINI_API_KEY);
const aiProvider = hasGeminiKey ? new GeminiAIProvider(process.env.GEMINI_API_KEY) : new MockAIProvider();
const aiService = new AIService(aiProvider);

console.log(`[Config] OCR Provider initialized: ${ocrProvider.name}`);
console.log(`[Config] AI Provider initialized: ${aiProvider.name}`);

module.exports = {
  ocrService,
  aiService,
  ocrProviderName: ocrProvider.name,
  aiProviderName: aiProvider.name
};
