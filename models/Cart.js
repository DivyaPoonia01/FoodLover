const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema({
    name: String,
    price: Number,
    quantity: Number,
    totalPrice: Number
});

module.exports = mongoose.model('Cart', cartSchema);
