const mongoose = require('mongoose');
const Schema = mongoose.Schema;

// Define the schema for the Reservation model
const reservationSchema = new Schema({
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },    // Added phone field
    numberOfGuests: { type: Number, required: true }, // Changed from 'seats' to 'numberOfGuests'
     reservationStart: { type: Date, required: true },
    reservationEnd: { type: Date, required: true },
  //  reservationDate: { type: Date, required: true }, // Just type Date
     tableId: { type: Number, required: true }, // Add this
    message: { type: String }   // Added message field
});

// Create a model based on the schema
const Reservation = mongoose.model('Reservation', reservationSchema);

module.exports = Reservation;
