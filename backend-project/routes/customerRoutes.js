const express = require('express');
const router = express.Router();
const { addCustomer, getCustomers, getCustomer } = require('../controllers/customerController');
const { protect } = require('../middleware/auth');

router.post('/', protect, addCustomer);
router.get('/', protect, getCustomers);
router.get('/:id', protect, getCustomer);

module.exports = router;
