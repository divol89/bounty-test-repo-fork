/**
 * Tests for Password Reset Service
 * Demonstrates the bug with case-sensitive email handling
 */

const PasswordResetService = require('../src/passwordReset');

// Mock email provider
class MockEmailProvider {
  constructor() {
    this.sentEmails = [];
    this.shouldFail = false;
  }

  async send(to, subject, body) {
    if (this.shouldFail) return false;
    this.sentEmails.push({ to, subject, body });
    return true;
  }
}

// Test database
const mockUsersDB = [
  { id: 1, email: 'user@example.com', name: 'Test User' },
  { id: 2, email: 'admin@company.com', name: 'Admin' },
  { id: 3, email: 'John.Doe@Test.ORG', name: 'John Doe' }
];

async function runTests() {
  console.log('🧪 Running Password Reset Tests\n');
  
  let passed = 0;
  let failed = 0;

  // Test 1: Normal email should work
  {
    const provider = new MockEmailProvider();
    const service = new PasswordResetService(provider);
    const result = await service.requestPasswordReset('user@example.com', 1);
    
    if (result === true) {
      console.log('✅ Test 1 PASSED: Normal email works');
      passed++;
    } else {
      console.log('❌ Test 1 FAILED: Normal email should work');
      failed++;
    }
  }

  // Test 2: BUG - Email with different case fails to find user
  {
    const provider = new MockEmailProvider();
    const service = new PasswordResetService(provider);
    
    // User registered with lowercase
    const user = service.findUserByEmail('USER@EXAMPLE.COM', mockUsersDB);
    
    if (user !== null && user.email === 'user@example.com') {
      console.log('✅ Test 2 PASSED: Case-insensitive lookup works');
      passed++;
    } else {
      console.log('❌ Test 2 FAILED: Case-insensitive lookup should work');
      console.log('   Expected: Find user@example.com regardless of case');
      console.log('   Actual:', user);
      failed++;
    }
  }

  // Test 3: BUG - Token verification fails with different case email
  {
    const provider = new MockEmailProvider();
    const service = new PasswordResetService(provider);
    
    await service.requestPasswordReset('User@Example.COM', 1);
    
    // Get the token
    let token = null;
    for (const [t, data] of service.pendingResets) {
      token = t;
      break;
    }
    
    // Try to verify with lowercase email
    const isValid = service.verifyToken(token, 'user@example.com');
    
    if (isValid === true) {
      console.log('✅ Test 3 PASSED: Token verification is case-insensitive');
      passed++;
    } else {
      console.log('❌ Test 3 FAILED: Token verification should be case-insensitive');
      console.log('   Requested reset with: User@Example.COM');
      console.log('   Verified with: user@example.com');
      console.log('   Expected: true (should match regardless of case)');
      console.log('   Actual: false');
      failed++;
    }
  }

  // Test 4: Mixed case email should still send
  {
    const provider = new MockEmailProvider();
    const service = new PasswordResetService(provider);
    const result = await service.requestPasswordReset('Mixed.Case@Email.COM', 1);
    
    if (result === true) {
      console.log('✅ Test 4 PASSED: Mixed case email sends successfully');
      passed++;
    } else {
      console.log('❌ Test 4 FAILED: Mixed case email should send');
      failed++;
    }
  }

  console.log(`\n📊 Results: ${passed} passed, ${failed} failed`);
  console.log('\n💡 Summary:');
  console.log('   The service has case-sensitivity bugs in email handling.');
  console.log('   This causes issues in production where users may type');
  console.log('   their email with different casing than stored in DB.');
  
  return failed === 0;
}

runTests().then(success => {
  process.exit(success ? 0 : 1);
});
