# Bounty Test Repository

Test repository for bounty #8 - Password reset email bug fix.

## Issue
Password reset email not sent for some users. The reset flow works locally but fails in production intermittently.

## Root Cause
Case-sensitivity in email handling. The service was comparing emails with strict equality (`===`) instead of normalizing to lowercase first.

## Changes
- Normalized email to lowercase in `requestPasswordReset()`
- Fixed `findUserByEmail()` to use case-insensitive comparison
- Fixed `verifyToken()` to normalize email before comparison

## Testing
```bash
npm test
```

## Files Modified
- `src/passwordReset.js` - Main service with bug fixes
- `tests/passwordReset.test.js` - Test suite
