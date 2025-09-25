const mongoose = require('mongoose');

const responseSchema = new mongoose.Schema({
    contactId: { type: mongoose.Schema.Types.ObjectId, required: true }, // Using Number for contactId
    email: { type: String, required: true },
    response: { type: String, required: true },
    timestamp: { type: Date, default: Date.now }
});

const Response = mongoose.model('Response', responseSchema);

module.exports = Response;
