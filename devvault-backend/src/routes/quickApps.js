const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');

/**
 * GET /api/quick-apps
 * Get all available quick apps
 */
router.get('/', async (req, res, next) => {
  try {
    const { data: apps, error } = await supabase
      .from('quick_apps')
      .select('*')
      .order('name', { ascending: true });
    
    if (error) throw error;
    
    res.json({ 
      success: true,
      count: apps.length,
      apps 
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/quick-apps/:id
 * Get a specific quick app
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const { data: app, error } = await supabase
      .from('quick_apps')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error || !app) {
      return res.status(404).json({ 
        error: 'Not found',
        message: 'Quick app does not exist' 
      });
    }
    
    res.json({ 
      success: true,
      app 
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/quick-apps
 * Create a new quick app
 * TODO: Add admin authentication middleware
 */
router.post('/', async (req, res, next) => {
  try {
    const { id, name, url, icon_url } = req.body;
    
    // Validate input
    if (!id || !name || !url) {
      return res.status(400).json({ 
        error: 'Validation error',
        message: 'id, name, and url are required' 
      });
    }
    
    const { data: app, error } = await supabase
      .from('quick_apps')
      .insert([{ id, name, url, icon_url }])
      .select()
      .single();
    
    if (error) {
      if (error.code === '23505') {
        return res.status(400).json({ 
          error: 'App already exists',
          message: 'Quick app with this ID already exists' 
        });
      }
      throw error;
    }
    
    res.status(201).json({ 
      success: true,
      message: 'Quick app created successfully',
      app 
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
