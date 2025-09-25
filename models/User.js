const mongoose = require('mongoose');
const Schema = mongoose.Schema;

// Define the schema for the User model
const userSchema = new Schema({
    name: { type: String, 
        required: [true, "Name is required"] 
     },
    email: { type: String, 
          required: [true, "Email is required"], 
        unique: true, 
        lowercase: true, 
        match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"]
    },
    password: { type: String, 
          required: [true, "Password is required"], 
        minlength: [6, "Password must be at least 6 characters long"]
    },
    role: { type: String, enum: ['Admin', 'Editor', 'Customer', 'Support', 'Seller', 'Registered User'], required: true },
    age: { type: Number, required: true },  // Add age field
    phone: { type: String, required: true }, 
    isActive: { type: Boolean, default: true}
});

// Create a model based on the schema
const User = mongoose.model('User', userSchema);

module.exports = User;
