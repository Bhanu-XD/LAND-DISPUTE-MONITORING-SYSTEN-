const testOCR = require('./ocr.test');
const testAI = require('./ai.test');
const testMatching = require('./matching.test');
const testRisk = require('./risk.test');

async function runAllTests() {
  console.log('====================================================');
  console.log('🧪 Starting Land Dispute Monitoring System Tests 🧪');
  console.log('====================================================');
  
  try {
    await testOCR();
    await testAI();
    await testMatching();
    await testRisk();
    
    console.log('====================================================');
    console.log('🎉 SUCCESS: All backend services tested successfully! 🎉');
    console.log('====================================================');
    process.exit(0);
  } catch (error) {
    console.error('====================================================');
    console.error('❌ FAILURE: Tests failed with error:');
    console.error(error.stack || error.message || error);
    console.error('====================================================');
    process.exit(1);
  }
}

runAllTests();
