const Product = require('../models/product');

// ADD PRODUCT
const addProduct = async (req, res) => {
    try {
        const { name, description, price, image, category } = req.body;

        if (!name || !description || price === undefined || !image || !category) {
            return res.status(400).json({
                message: 'All product fields are required'
            });
        }

        if (Number(price) < 0 || !Number.isFinite(Number(price))) {
            return res.status(400).json({
                message: 'Invalid product price'
            });
        }

        const product = await Product.create({
            seller: req.user.id,
            name,
            description,
            price: Number(price),
            image,
            category
        });

        res.status(201).json({
            message: 'Product added successfully',
            product
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// GET ALL PRODUCTS
const getProducts = async (req, res) => {
    try {
        const products = await Product.find()
            .populate('seller', 'fullName email');

        res.json(products);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// GET SINGLE PRODUCT
const getProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id)
            .populate('seller', 'fullName email');

        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        res.json(product);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// DELETE PRODUCT (OWNER ONLY)
const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        if (product.seller.toString() !== req.user.id) {
            return res.status(403).json({
                message: 'You cannot delete this product'
            });
        }

        await product.deleteOne();

        res.json({ message: 'Product deleted successfully' });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    addProduct,
    getProducts,
    getProduct,
    deleteProduct
};