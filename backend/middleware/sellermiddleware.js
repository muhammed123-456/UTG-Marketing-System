const sellerOnly = (req, res, next) => {
    if (req.user && req.user.accountType === 'seller') {
        return next();
    }

    return res.status(403).json({
        message: 'Access denied. Sellers only.'
    });
};

module.exports = sellerOnly;