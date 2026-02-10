const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const authMiddleware = require('../middleware/authMiddleware');
const { generateVoucherCodes, isValidVoucherFormat } = require('../utils/voucherGenerator');

/**
 * POST /api/vouchers/verify
 * Verify and use a voucher code
 * Requires authentication
 */
router.post('/verify', authMiddleware, async (req, res, next) => {
  try {
    const { code } = req.body;
    const userId = req.user.userId;
    
    // Validate input
    if (!code) {
      return res.status(400).json({ 
        error: 'Validation error',
        message: 'Voucher code is required' 
      });
    }
    
    // Validate format
    if (!isValidVoucherFormat(code)) {
      return res.status(400).json({ 
        error: 'Invalid format',
        message: 'Voucher code format is invalid. Expected: XXXX-XXXX-XXXX-XXXX' 
      });
    }
    
    // Check if voucher exists and is unused
    const { data: voucher, error } = await supabase
      .from('vouchers')
      .select('*')
      .eq('code', code.toUpperCase())
      .single();
    
    if (error || !voucher) {
      return res.status(404).json({ 
        error: 'Invalid voucher',
        message: 'Voucher code does not exist' 
      });
    }
    
    if (voucher.status !== 'unused') {
      return res.status(400).json({ 
        error: 'Voucher already used',
        message: 'This voucher has already been redeemed',
        usedAt: voucher.used_at,
        usedBy: voucher.user_id
      });
    }
    
    // Mark as used
    const { error: updateError } = await supabase
      .from('vouchers')
      .update({ 
        status: 'used', 
        user_id: userId,
        used_at: new Date().toISOString()
      })
      .eq('code', code.toUpperCase());
    
    if (updateError) throw updateError;
    
    res.json({ 
      success: true, 
      message: 'Voucher verified successfully! You can now download extensions.',
      voucher: {
        code: voucher.code,
        usedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/vouchers/generate
 * Generate new voucher codes
 * TODO: Add admin authentication middleware
 */
router.post('/generate', async (req, res, next) => {
  try {
    const { count = 1 } = req.body;
    
    // Validate count
    if (count < 1 || count > 100) {
      return res.status(400).json({ 
        error: 'Validation error',
        message: 'Count must be between 1 and 100' 
      });
    }
    
    // Generate voucher codes
    const codes = generateVoucherCodes(count);
    const vouchers = codes.map(code => ({ code }));
    
    // Insert into database
    const { data, error } = await supabase
      .from('vouchers')
      .insert(vouchers)
      .select();
    
    if (error) throw error;
    
    res.status(201).json({ 
      success: true,
      message: `Generated ${count} voucher(s)`,
      vouchers: data.map(v => ({
        code: v.code,
        status: v.status,
        createdAt: v.created_at
      }))
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/vouchers/check/:code
 * Check voucher status without using it
 */
router.get('/check/:code', async (req, res, next) => {
  try {
    const { code } = req.params;
    
    // Validate format
    if (!isValidVoucherFormat(code)) {
      return res.status(400).json({ 
        error: 'Invalid format',
        message: 'Voucher code format is invalid' 
      });
    }
    
    // Get voucher
    const { data: voucher, error } = await supabase
      .from('vouchers')
      .select('code, status, created_at, used_at')
      .eq('code', code.toUpperCase())
      .single();
    
    if (error || !voucher) {
      return res.status(404).json({ 
        error: 'Not found',
        message: 'Voucher code does not exist' 
      });
    }
    
    res.json({ 
      success: true,
      voucher: {
        code: voucher.code,
        status: voucher.status,
        createdAt: voucher.created_at,
        usedAt: voucher.used_at
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/vouchers/my
 * Get user's used vouchers
 * Requires authentication
 */
router.get('/my', authMiddleware, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    
    const { data: vouchers, error } = await supabase
      .from('vouchers')
      .select('code, status, created_at, used_at')
      .eq('user_id', userId)
      .order('used_at', { ascending: false });
    
    if (error) throw error;
    
    res.json({ 
      success: true,
      count: vouchers.length,
      vouchers 
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
