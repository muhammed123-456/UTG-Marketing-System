const express = require('express');
const router = express.Router();

const protect = require('../middleware/authmiddleware');
const sellerOnly = require('../middleware/sellermiddleware');

const {
    addProduct,
    getProducts,
    getProduct,
    deleteProduct
} = require('../controllers/productcontroller');

// Public routes
router.get('/', getProducts);
router.get('/:id', getProduct);

// Seller-only routes
router.post('/', protect, sellerOnly, addProduct);
router.delete('/:id', protect, sellerOnly, deleteProduct);

module.exports = router;