const express = require('express');
const router = express.Router();
const { addProduct, getProducts, getProduct } = require('../controllers/productController');
const { protect } = require('../middleware/auth');

router.post('/', protect, addProduct);
router.get('/', protect, getProducts);
router.get('/:id', protect, getProduct);

module.exports = router;
