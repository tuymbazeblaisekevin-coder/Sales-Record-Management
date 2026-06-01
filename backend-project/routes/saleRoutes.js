const express = require('express');
const router = express.Router();
const { addSale, getSales, getSale, updateSale, deleteSale } = require('../controllers/saleController');
const { protect } = require('../middleware/auth');

router.post('/', protect, addSale);
router.get('/', protect, getSales);
router.get('/:id', protect, getSale);
router.put('/:id', protect, updateSale);
router.delete('/:id', protect, deleteSale);

module.exports = router;
