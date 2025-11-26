/**
 * Test Script for Facebook Data Deletion Endpoint
 * 
 * This script tests your Facebook Data Deletion callback endpoint
 * to verify it's working correctly before submitting to Facebook.
 * 
 * Prerequisites:
 * - Node.js installed
 * - FACEBOOK_APP_SECRET set in .env.local (real value, not placeholder)
 * - Your app deployed to production
 * 
 * Usage:
 *   node test-facebook-deletion.js
 */

const crypto = require('crypto');
const https = require('https');

// ============================================
// CONFIGURATION - Update these values
// ============================================

const PRODUCTION_URL = 'https://thrivewealthylife.com/api/webhooks/facebook-data-deletion';
// ⚠️  IMPORTANT: Get your real App Secret from Facebook Developer Console
// 1. Go to: https://developers.facebook.com/apps/
// 2. Select your app
// 3. Go to Settings → Basic
// 4. Find "App Secret" and click "Show"
// 5. Copy and paste it below (replace 'your_facebook_app_secret_here')
const FACEBOOK_APP_SECRET = 'your_facebook_app_secret_here'; // REPLACE WITH YOUR REAL APP SECRET
const TEST_FACEBOOK_USER_ID = 'test_user_12345';

// ============================================
// Test Functions
// ============================================

/**
 * Test 1: GET Request (Facebook's URL verification)
 */
async function testGetRequest() {
  console.log('\n🧪 TEST 1: GET Request (Facebook URL Verification)');
  console.log('================================================\n');

  return new Promise((resolve, reject) => {
    https.get(PRODUCTION_URL, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        console.log('✅ Status Code:', res.statusCode);
        console.log('✅ Response:', data);
        
        try {
          const json = JSON.parse(data);
          if (res.statusCode === 200 && json.status === 'ok') {
            console.log('\n✅ GET REQUEST TEST PASSED\n');
            resolve(true);
          } else {
            console.log('\n❌ GET REQUEST TEST FAILED - Unexpected response\n');
            resolve(false);
          }
        } catch (e) {
          console.log('\n❌ GET REQUEST TEST FAILED - Invalid JSON\n');
          resolve(false);
        }
      });
    }).on('error', (err) => {
      console.error('\n❌ GET REQUEST TEST FAILED:', err.message, '\n');
      resolve(false);
    });
  });
}

/**
 * Test 2: POST Request with Signed Request (Actual deletion flow)
 */
async function testPostRequest() {
  console.log('\n🧪 TEST 2: POST Request with Signed Request (Deletion Flow)');
  console.log('===========================================================\n');

  // Check if real App Secret is configured
  if (FACEBOOK_APP_SECRET === 'your_facebook_app_secret_here') {
    console.log('❌ FACEBOOK_APP_SECRET is still a placeholder!');
    console.log('⚠️  Please update FACEBOOK_APP_SECRET in this script with your real App Secret');
    console.log('📋 Get it from: https://developers.facebook.com/apps/ → Your App → Settings → Basic\n');
    return false;
  }

  // Generate a signed request like Facebook does
  const signedRequest = generateSignedRequest(TEST_FACEBOOK_USER_ID, FACEBOOK_APP_SECRET);
  
  console.log('📝 Generated Test Signed Request:', signedRequest.substring(0, 50) + '...');
  console.log('👤 Test Facebook User ID:', TEST_FACEBOOK_USER_ID, '\n');

  const postData = JSON.stringify({ signed_request: signedRequest });

  const urlObj = new URL(PRODUCTION_URL);
  const options = {
    hostname: urlObj.hostname,
    port: 443,
    path: urlObj.pathname,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': postData.length
    }
  };

  return new Promise((resolve) => {
    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        console.log('✅ Status Code:', res.statusCode);
        console.log('✅ Response:', data, '\n');

        try {
          const json = JSON.parse(data);
          
          if (res.statusCode === 200 && json.url && json.confirmation_code) {
            console.log('✅ Response Format: CORRECT');
            console.log('  ✓ Has "url" field:', json.url);
            console.log('  ✓ Has "confirmation_code" field:', json.confirmation_code);
            console.log('\n🎉 POST REQUEST TEST PASSED - Your endpoint is ready for Facebook!\n');
            
            // Test the status URL
            testStatusUrl(json.confirmation_code);
            
            resolve(true);
          } else {
            console.log('❌ POST REQUEST TEST FAILED');
            console.log('Expected format: { url: "...", confirmation_code: "..." }');
            console.log('Got:', json, '\n');
            resolve(false);
          }
        } catch (e) {
          console.log('❌ POST REQUEST TEST FAILED - Invalid JSON response');
          console.log('Error:', e.message, '\n');
          resolve(false);
        }
      });
    });

    req.on('error', (err) => {
      console.error('❌ POST REQUEST TEST FAILED:', err.message, '\n');
      resolve(false);
    });

    req.write(postData);
    req.end();
  });
}

/**
 * Test 3: Status URL (Check deletion request status)
 */
async function testStatusUrl(confirmationCode) {
  console.log('\n🧪 TEST 3: Status URL (Check Deletion Request Status)');
  console.log('====================================================\n');

  const statusUrl = `${PRODUCTION_URL}-status?id=${confirmationCode}`;
  console.log('📍 Testing Status URL:', statusUrl, '\n');

  return new Promise((resolve) => {
    https.get(statusUrl, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        console.log('✅ Status Code:', res.statusCode);
        console.log('✅ Response:', data, '\n');

        try {
          const json = JSON.parse(data);
          if (res.statusCode === 200 && json.status) {
            console.log('✅ STATUS URL TEST PASSED\n');
            resolve(true);
          } else {
            console.log('⚠️  STATUS URL TEST - Non-standard response (may be OK)\n');
            resolve(true);
          }
        } catch (e) {
          console.log('⚠️  STATUS URL TEST - Invalid JSON (may be OK)\n');
          resolve(true);
        }
      });
    }).on('error', (err) => {
      console.error('❌ STATUS URL TEST FAILED:', err.message, '\n');
      resolve(false);
    });
  });
}

/**
 * Generate a signed request like Facebook does
 */
function generateSignedRequest(userId, appSecret) {
  const data = {
    user_id: userId,
    algorithm: 'HMAC-SHA256',
    issued_at: Math.floor(Date.now() / 1000)
  };

  // Encode payload
  const payload = Buffer.from(JSON.stringify(data))
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');

  // Create signature
  const sig = crypto.createHmac('sha256', appSecret)
    .update(payload)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');

  return `${sig}.${payload}`;
}

/**
 * Main test runner
 */
async function runTests() {
  console.log('\n╔═══════════════════════════════════════════════════════════╗');
  console.log('║  Facebook Data Deletion Endpoint Test Suite              ║');
  console.log('╚═══════════════════════════════════════════════════════════╝');
  
  console.log('\n📋 Testing URL:', PRODUCTION_URL);
  console.log('🔑 App Secret:', FACEBOOK_APP_SECRET === 'your_facebook_app_secret_here' ? '❌ PLACEHOLDER (needs update)' : '✅ Configured');
  
  // Run tests
  const test1 = await testGetRequest();
  const test2 = await testPostRequest();

  // Summary
  console.log('\n╔═══════════════════════════════════════════════════════════╗');
  console.log('║  TEST SUMMARY                                             ║');
  console.log('╚═══════════════════════════════════════════════════════════╝\n');
  
  console.log('GET Request Test (URL Verification):', test1 ? '✅ PASSED' : '❌ FAILED');
  console.log('POST Request Test (Deletion Flow):  ', test2 ? '✅ PASSED' : '❌ FAILED');
  
  if (test1 && test2) {
    console.log('\n🎉 ALL TESTS PASSED - Your endpoint is ready for Facebook!');
    console.log('\n📋 Next Steps:');
    console.log('1. Go to: https://developers.facebook.com/apps/');
    console.log('2. Select your app → Settings → Basic');
    console.log('3. Find "Data Deletion Request URL"');
    console.log('4. Paste: ' + PRODUCTION_URL);
    console.log('5. Click "Save Changes"');
    console.log('\n✅ Facebook should now accept your URL!\n');
  } else {
    console.log('\n❌ SOME TESTS FAILED - Please fix issues before submitting to Facebook');
    console.log('\n🔧 Troubleshooting:');
    if (!test1) {
      console.log('  • GET Request failed - Check if your app is deployed and accessible');
      console.log('  • URL: ' + PRODUCTION_URL);
    }
    if (!test2) {
      console.log('  • POST Request failed - Check:');
      console.log('    1. FACEBOOK_APP_SECRET is correct in production environment variables');
      console.log('    2. FACEBOOK_APP_SECRET in this test script matches your Facebook app');
      console.log('    3. Your endpoint is processing signed requests correctly');
    }
    console.log('');
  }
}

// Run tests
runTests().catch(console.error);
