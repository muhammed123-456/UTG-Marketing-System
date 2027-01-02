const express = require('express');
const router = express.Router();

const protect = require('../middleware/authmiddleware');

router.get('/profile', protect, (req, res) => {
    if (req.user.accountType !== 'buyer') {
        return res.status(403).json({
            message: 'Buyers only'
        });
    }

    res.json({
        message: 'Buyer profile accessed successfully',
        user: req.user
    });
});

module.exports = router;