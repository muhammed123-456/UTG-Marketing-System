const express = require('express');
const router = express.Router();

const protect = require('../middleware/authmiddleware');
const sellerOnly = require('../middleware/sellermiddleware');

router.get('/profile', protect, sellerOnly, (req, res) => {
    res.json({
        message: 'Seller profile accessed successfully',
        user: req.user
    });
});

module.exports = router;