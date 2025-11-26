/**
 * Test Script for Facebook Data Deletion Endpoint
 * 
 * This script tests your Facebook Data Deletion callback endpoint
 * to ensure it's ready for Facebook's verification.
 * 
 * INSTRUCTIONS:
 * 1. Replace FACEBOOK_APP_SECRET below with your ACTUAL App Secret
 * 2. Run: node test-facebook-deletion.js
 * 3. All tests should pass before submitting to Facebook
 */

// ============================================
// CONFIGURATION - REPLACE THIS VALUE
// ============================================
const FACEBOOK_APP_SECRET = 'your_actual_app_secret_here'; // ⚠️ REPLACE WITH YOUR REAL APP SECRET

// Test Configuration
const TEST_CONFIG = {
  // Local testing URL (for development)
  LOCAL_URL: 'http://localhost:3000/api/webhooks/facebook-data-deletion',
  
  // Production URL (for final verification before Facebook submission)
  PRODUCTION_URL: 'https://thrivewealthylife.com/api/webhooks/facebook-data-deletion',
  
  // Test with production URL by default (change to LOCAL_URL for local testing)
  USE_PRODUCTION: true,
};

// Get the URL to test based on configuration
const ENDPOINT_URL = TEST_CONFIG.USE_PRODUCTION 
  ? TEST_CONFIG.PRODUCTION_URL 
  : TEST_CONFIG.LOCAL_URL;

console.log('\n🧪 Facebook Data Deletion Endpoint Test Suite\n');
console.log(`Testing endpoint: ${ENDPOINT_URL}`);
console.log(`Mode: ${TEST_CONFIG.USE_PRODUCTION ? 'PRODUCTION' : 'LOCAL DEVELOPMENT'}\n`);

// ============================================
// VALIDATION
// ============================================

if (FACEBOOK_APP_SECRET === 'your_actual_app_secret_here') {
  console.error('❌ ERROR: Please replace FACEBOOK_APP_SECRET with your actual App Secret from Facebook');
  console.error('\n📝 How to get your App Secret:');
  console.error('1. Go to https://developers.facebook.com/apps/');
  console.error('2. Select your app');
  console.error('3. Navigate to Settings → Basic');
  console.error('4. Find "App Secret" and click "Show"');
  console.error('5. Copy the value and replace the placeholder in this script\n');
  process.exit(1);
}

// ============================================
// HELPER FUNCTIONS
// ============================================

const crypto = require('crypto');

/**
 * Create a Facebook-style signed request for testing
 */
function createSignedRequest(userId, appSecret) {
  const payload = {
    algorithm: 'HMAC-SHA256',
    issued_at: Math.floor(Date.now() / 1000),
    user_id: userId,
  };

  const payloadJson = JSON.stringify(payload);
  const payloadBase64 = Buffer.from(payloadJson)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');

  const signature = crypto
    .createHmac('sha256', appSecret)
    .update(payloadBase64)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');

  return `${signature}.${payloadBase64}`;
}

// ============================================
// TEST FUNCTIONS
// ============================================

async function testGetRequest() {
  console.log('📡 Test 1: GET Request (Facebook URL Verification)');
  console.log('   Purpose: Facebook sends GET requests to verify the URL exists\n');

  try {
    const response = await fetch(ENDPOINT_URL, {
      method: 'GET',
    });

    const data = await response.json();

    if (response.status === 200 && data.status === 'ok') {
      console.log('   ✅ GET REQUEST TEST PASSED');
      console.log(`   Response: ${JSON.stringify(data)}\n`);
      return true;
    } else {
      console.log('   ❌ GET REQUEST TEST FAILED');
      console.log(`   Status: ${response.status}`);
      console.log(`   Response: ${JSON.stringify(data)}\n`);
      return false;
    }
  } catch (error) {
    console.log('   ❌ GET REQUEST TEST FAILED');
    console.log(`   Error: ${error.message}\n`);
    return false;
  }
}

async function testPostRequest() {
  console.log('📡 Test 2: POST Request (Data Deletion Request)');
  console.log('   Purpose: Simulates Facebook sending an actual deletion request\n');

  try {
    const testUserId = 'test_user_' + Date.now();
    const signedRequest = createSignedRequest(testUserId, FACEBOOK_APP_SECRET);

    const response = await fetch(ENDPOINT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        signed_request: signedRequest,
      }),
    });

    const data = await response.json();

    if (
      response.status === 200 &&
      data.url &&
      data.confirmation_code
    ) {
      console.log('   ✅ POST REQUEST TEST PASSED - Your endpoint is ready for Facebook!');
      console.log(`   Confirmation Code: ${data.confirmation_code}`);
      console.log(`   Status URL: ${data.url}\n`);
      return { success: true, statusUrl: data.url };
    } else {
      console.log('   ❌ POST REQUEST TEST FAILED');
      console.log(`   Status: ${response.status}`);
      console.log(`   Response: ${JSON.stringify(data)}`);
      
      if (data.error === 'Invalid signed request') {
        console.log('\n   💡 TIP: Your FACEBOOK_APP_SECRET might be incorrect.');
        console.log('   Double-check it matches exactly with your Facebook App settings.');
      }
      console.log('');
      return { success: false };
    }
  } catch (error) {
    console.log('   ❌ POST REQUEST TEST FAILED');
    console.log(`   Error: ${error.message}\n`);
    return { success: false };
  }
}

async function testStatusUrl(statusUrl) {
  console.log('📡 Test 3: Status URL Check');
  console.log('   Purpose: Verify the deletion status endpoint is working\n');

  try {
    const response = await fetch(statusUrl);
    const data = await response.json();

    if (response.status === 200) {
      console.log('   ✅ STATUS URL TEST PASSED');
      console.log(`   Response: ${JSON.stringify(data)}\n`);
      return true;
    } else {
      console.log('   ❌ STATUS URL TEST FAILED');
      console.log(`   Status: ${response.status}`);
      console.log(`   Response: ${JSON.stringify(data)}\n`);
      return false;
    }
  } catch (error) {
    console.log('   ❌ STATUS URL TEST FAILED');
    console.log(`   Error: ${error.message}\n`);
    return false;
  }
}

// ============================================
// RUN ALL TESTS
// ============================================

async function runTests() {
  console.log('='.repeat(70));
  console.log('STARTING TEST SUITE');
  console.log('='.repeat(70) + '\n');

  const test1 = await testGetRequest();
  const test2 = await testPostRequest();
  const test3 = test2.success ? await testStatusUrl(test2.statusUrl) : false;

  console.log('='.repeat(70));
  console.log('TEST RESULTS SUMMARY');
  console.log('='.repeat(70));
  console.log(`GET Request Test:    ${test1 ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`POST Request Test:   ${test2.success ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Status URL Test:     ${test3 ? '✅ PASS' : '❌ FAIL'}`);
  console.log('='.repeat(70) + '\n');

  if (test1 && test2.success && test3) {
    console.log('🎉 ALL TESTS PASSED - Your endpoint is ready for Facebook!\n');
    console.log('📋 NEXT STEPS:');
    console.log('1. Go to https://developers.facebook.com/apps/');
    console.log('2. Select your app → Settings → Basic');
    console.log('3. Find "Data Deletion Request URL"');
    console.log(`4. Enter: ${ENDPOINT_URL}`);
    console.log('5. Click "Save Changes"\n');
    console.log('✅ Facebook will verify the URL and should accept it immediately.\n');
  } else {
    console.log('❌ SOME TESTS FAILED - Please fix the issues before submitting to Facebook\n');
    console.log('📋 TROUBLESHOOTING:');
    if (!test1) {
      console.log('• GET test failed: Check if the server is running and the URL is correct');
    }
    if (!test2.success) {
      console.log('• POST test failed: Verify FACEBOOK_APP_SECRET matches your Facebook app');
      console.log('• Check .env.local has the correct FACEBOOK_APP_SECRET value');
      console.log('• Restart your server if you just updated the .env.local file');
    }
    if (!test3) {
      console.log('• Status URL test failed: Check database connection and table schema');
    }
    console.log('');
  }
}

// Run the tests
runTests().catch(console.error);
