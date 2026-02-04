/**
 * Password Reset Service
 * Handles password reset email functionality
 */

class PasswordResetService {
  constructor(emailProvider) {
    this.emailProvider = emailProvider;
    this.pendingResets = new Map(); // Almacena tokens de reset
  }

  /**
   * Request password reset
   * @param {string} email - User email
   * @param {string} userId - User ID from database
   * @returns {Promise<boolean>} - Success status
   */
  async requestPasswordReset(email, userId) {
    try {
      // FIX: Normalizamos el email a lowercase para evitar problemas de case-sensitivity
      const normalizedEmail = email.toLowerCase().trim();
      
      if (!this.isValidEmail(normalizedEmail)) {
        console.log('Invalid email format:', normalizedEmail);
        return false;
      }

      // Generate reset token
      const token = this.generateToken();
      
      // Store token with normalized email
      this.pendingResets.set(token, {
        email: normalizedEmail, // FIX: Guardamos el email normalizado
        userId: userId,
        createdAt: Date.now()
      });

      // Send email (using original for display, but normalized for logic)
      const emailSent = await this.sendResetEmail(normalizedEmail, token);
      
      if (!emailSent) {
        console.log('Failed to send reset email to:', normalizedEmail);
        return false;
      }

      console.log('Password reset email sent to:', normalizedEmail);
      return true;
    } catch (error) {
      console.error('Error in requestPasswordReset:', error);
      return false;
    }
  }

  /**
   * Validate email format
   * @param {string} email 
   * @returns {boolean}
   */
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Generate random token
   * @returns {string}
   */
  generateToken() {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  /**
   * Send reset email via provider
   * @param {string} email 
   * @param {string} token 
   * @returns {Promise<boolean>}
   */
  async sendResetEmail(email, token) {
    const subject = 'Password Reset Request';
    const body = `Click here to reset your password: /reset?token=${token}`;
    
    return await this.emailProvider.send(email, subject, body);
  }

  /**
   * Find user by email in database
   * FIX: Búsqueda case-insensitive para encontrar usuarios sin importar el case
   * @param {string} email 
   * @param {Array} usersDB 
   * @returns {Object|null}
   */
  findUserByEmail(email, usersDB) {
    // FIX: Normalizamos a lowercase antes de comparar
    const normalizedEmail = email.toLowerCase().trim();
    return usersDB.find(user => user.email.toLowerCase() === normalizedEmail) || null;
  }

  /**
   * Verify if reset token is valid
   * @param {string} token 
   * @param {string} email 
   * @returns {boolean}
   */
  verifyToken(token, email) {
    const resetData = this.pendingResets.get(token);
    if (!resetData) return false;

    // FIX: Comparación case-insensitive del email
    const normalizedEmail = email.toLowerCase().trim();
    if (resetData.email !== normalizedEmail) return false;

    // Check expiration (24 hours)
    const now = Date.now();
    const tokenAge = now - resetData.createdAt;
    if (tokenAge > 24 * 60 * 60 * 1000) return false;

    return true;
  }
}

module.exports = PasswordResetService;
