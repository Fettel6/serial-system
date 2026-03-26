const express = require('express');

const asyncHandler = require('../utils/asyncHandler');
const { getPublicSettings } = require('../services/siteSettingsStore');

const router = express.Router();

router.get('/settings', asyncHandler(async (req, res) => {
  const settings = await getPublicSettings();
  res.json(settings);
}));

module.exports = router;

