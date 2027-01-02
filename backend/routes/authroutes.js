const express = require('express');
const router = express.Router();

const { register, login } = require('../controllers/authcontroller');

// Test authentication route
router.get('/', (req, res) => {
    res.json({
        message: 'Authentication routes working'
    });
});

// Registration
router.post('/register', register);

// Login
router.post('/login', login);

module.exports = router;