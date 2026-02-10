const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const authMiddleware = require('../middleware/authMiddleware');
const { encrypt, decrypt } = require('../utils/encryption');

/**
 * POST /api/cookies/:appId
 * Save cookies for a specific app
 * Requires authentication
 */
router.post('/:appId', authMiddleware, async (req, res, next) => {
  try {
    const { appId } = req.params;
    const { cookies } = req.body;
    const userId = req.user.userId;
    
    // Validate input
    if (!cookies || !Array.isArray(cookies)) {
      return res.status(400).json({ 
        error: 'Validation error',
        message: 'Cookies must be an array' 
      });
    }
    
    // Validate app exists
    const { data: app, error: appError } = await supabase
      .from('quick_apps')
      .select('id')
      .eq('id', appId)
      .single();
    
    if (appError || !app) {
      return res.status(404).json({ 
        error: 'App not found',
        message: 'Quick app does not exist' 
      });
    }
    
    // Encrypt cookies
    const encryptedData = encrypt(cookies);
    
    // Check if cookies already exist for this user and app
    const { data: existing } = await supabase
      .from('cookies')
      .select('id')
      .eq('user_id', userId)
      .eq('app_id', appId)
      .single();
    
    if (existing) {
      // Update existing
      const { error: updateError } = await supabase
        .from('cookies')
        .update({ 
          data: encryptedData,
          updated_at: new Date().toISOString()
        })
        .eq('id', existing.id);
      
      if (updateError) throw updateError;
      
      return res.json({ 
        success: true,
        message: 'Cookies updated successfully',
        appId,
        cookieCount: cookies.length
      });
    } else {
      // Insert new
      const { error: insertError } = await supabase
        .from('cookies')
        .insert([{ 
          user_id: userId,
          app_id: appId,
          data: encryptedData
        }]);
      
      if (insertError) throw insertError;
      
      return res.status(201).json({ 
        success: true,
        message: 'Cookies saved successfully',
        appId,
        cookieCount: cookies.length
      });
    }
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/cookies/:appId
 * Get cookies for a specific app
 * Requires authentication
 */
router.get('/:appId', authMiddleware, async (req, res, next) => {
  try {
    const { appId } = req.params;
    const userId = req.user.userId;
    
    // Get cookies from database
    const { data: cookieData, error } = await supabase
      .from('cookies')
      .select('data, updated_at')
      .eq('user_id', userId)
      .eq('app_id', appId)
      .single();
    
    if (error || !cookieData) {
      return res.status(404).json({ 
        error: 'Not found',
        message: 'No cookies found for this app' 
      });
    }
    
    // Decrypt cookies
    const cookies = decrypt(cookieData.data);
    
    res.json({ 
      success: true,
      appId,
      cookies,
      cookieCount: Array.isArray(cookies) ? cookies.length : 0,
      lastUpdated: cookieData.updated_at
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/cookies/:appId
 * Delete cookies for a specific app
 * Requires authentication
 */
router.delete('/:appId', authMiddleware, async (req, res, next) => {
  try {
    const { appId } = req.params;
    const userId = req.user.userId;
    
    const { error } = await supabase
      .from('cookies')
      .delete()
      .eq('user_id', userId)
      .eq('app_id', appId);
    
    if (error) throw error;
    
    res.json({ 
      success: true,
      message: 'Cookies deleted successfully',
      appId
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/cookies
 * Get all apps with cookies for current user
 * Requires authentication
 */
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    
    const { data: cookiesData, error } = await supabase
      .from('cookies')
      .select(`
        app_id,
        updated_at,
        quick_apps (
          id,
          name,
          url,
          icon_url
        )
      `)
      .eq('user_id', userId);
    
    if (error) throw error;
    
    const apps = cookiesData.map(item => ({
      appId: item.app_id,
      appName: item.quick_apps?.name,
      appUrl: item.quick_apps?.url,
      iconUrl: item.quick_apps?.icon_url,
      lastUpdated: item.updated_at
    }));
    
    res.json({ 
      success: true,
      count: apps.length,
      apps
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
