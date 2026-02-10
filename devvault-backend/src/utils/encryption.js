const CryptoJS = require('crypto-js');
const config = require('../config/env');

const ENCRYPTION_KEY = config.encryption.key;

/**
 * Encrypt data using AES encryption
 * @param {Object|String} data - Data to encrypt
 * @returns {String} - Encrypted string
 */
function encrypt(data) {
  try {
    const dataString = typeof data === 'string' ? data : JSON.stringify(data);
    const encrypted = CryptoJS.AES.encrypt(dataString, ENCRYPTION_KEY).toString();
    return encrypted;
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Failed to encrypt data');
  }
}

/**
 * Decrypt encrypted string
 * @param {String} encryptedData - Encrypted string
 * @returns {Object|String} - Decrypted data
 */
function decrypt(encryptedData) {
  try {
    const decrypted = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);
    const decryptedString = decrypted.toString(CryptoJS.enc.Utf8);
    
    if (!decryptedString) {
      throw new Error('Decryption failed - invalid key or corrupted data');
    }
    
    // Try to parse as JSON, return string if it fails
    try {
      return JSON.parse(decryptedString);
    } catch {
      return decryptedString;
    }
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error('Failed to decrypt data');
  }
}

module.exports = { encrypt, decrypt };
