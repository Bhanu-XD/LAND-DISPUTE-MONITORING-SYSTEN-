const OCRService = require('../ocr/interface');
const MockOCRProvider = require('../ocr/mockProvider');

async function testOCR() {
  console.log('Running: OCR Service Tests...');
  const ocr = new OCRService(new MockOCRProvider());

  // Test 1: Extract Text from court notice
  const res = await ocr.extractText('page_varthur_court.jpg');
  if (!res.text || typeof res.text !== 'string') {
    throw new Error('Expected text extraction to return a string');
  }
  if (!res.text.includes('Survey No. 104/A')) {
    throw new Error('Failed to find survey number 104/A in mock OCR text');
  }
  if (res.confidence < 0.9) {
    throw new Error('Expected OCR confidence to be greater than 90%');
  }

  // Test 2: Extract Layout
  const layoutRes = await ocr.extractLayout('page_varthur_court.jpg');
  if (!Array.isArray(layoutRes.layout) || layoutRes.layout.length === 0) {
    throw new Error('Expected layout extraction to return an array of bounding boxes');
  }

  console.log('✓ OCR Service tests passed successfully.');
}

module.exports = testOCR;
