const crypto = require('crypto');

/**
 * Generate a random voucher code in format: XXXX-XXXX-XXXX-XXXX
 * @returns {String} - Voucher code
 */
function generateVoucherCode() {
  const segments = [];
  
  for (let i = 0; i < 4; i++) {
    // Generate 2 random bytes (4 hex characters)
    const segment = crypto.randomBytes(2).toString('hex').toUpperCase();
    segments.push(segment);
  }
  
  return segments.join('-');
}

/**
 * Generate multiple voucher codes
 * @param {Number} count - Number of vouchers to generate
 * @returns {Array} - Array of voucher codes
 */
function generateVoucherCodes(count = 1) {
  const codes = [];
  const usedCodes = new Set();
  
  while (codes.length < count) {
    const code = generateVoucherCode();
    
    // Ensure uniqueness in this batch
    if (!usedCodes.has(code)) {
      codes.push(code);
      usedCodes.add(code);
    }
  }
  
  return codes;
}

/**
 * Validate voucher code format
 * @param {String} code - Voucher code to validate
 * @returns {Boolean} - True if valid format
 */
function isValidVoucherFormat(code) {
  // Format: XXXX-XXXX-XXXX-XXXX (16 hex characters with 3 dashes)
  const pattern = /^[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/;
  return pattern.test(code);
}

module.exports = { 
  generateVoucherCode, 
  generateVoucherCodes,
  isValidVoucherFormat 
};
