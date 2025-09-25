const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const User = require('./models/User');
const Contact = require('./models/Contact');
const Reservation = require('./models/Reservation');
const Cart = require('./models/Cart');
const Response = require('./models/response');
const bcrypt = require('bcrypt');


mongoose.connect('mongodb://localhost:27017/restaurantDB', {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log("Connected to MongoDB"))
.catch(err => console.error("MongoDB connection error:", err));


const app = express();
const port = 3000;

app.use(express.json());
app.use(cors());
app.use(express.static('public'));

// Middleware
app.use(bodyParser.json());


let users = [];

// Middleware to check role
function checkRole(allowedRoles) {
    return (req, res, next) => {
        const userId = parseInt(req.header('user-id')); // Expecting user ID in headers

        if (!userId) {
            return res.status(401).json({ message: "User ID not provided in headers" });
        }

        const users = readJSONFile(loginFilePath);
        const user = users.find(u => u.id === userId);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (!allowedRoles.includes(user.role)) {
            return res.status(403).json({ message: "Access denied: Insufficient permissions" });
        }

        req.user = user; // Attach user info to request
        next();
    };
}

// Route accessible to Customer only
app.get('/customer', checkRole(['Customer']), (req, res) => {
    res.status(200).json({ message: `Access granted to ${req.user.name} (${req.user.role})` });
});

// Route accessible to Support only
app.get('/support', checkRole(['Support']), (req, res) => {
    res.status(200).json({ message: `Access granted to ${req.user.name} (${req.user.role})` });
});

// Route accessible to Registered User only
app.get('/registered-user', checkRole(['Registered User']), (req, res) => {
    res.status(200).json({ message: `Access granted to ${req.user.name} (${req.user.role})` });
});

// Route accessible to Seller only
app.get('/seller', checkRole(['Seller']), (req, res) => {
    res.status(200).json({ message: `Access granted to ${req.user.name} (${req.user.role})` });
});

// Route accessible to Editor only
app.get('/editor', checkRole(['Editor']), (req, res) => {
    res.status(200).json({ message: `Access granted to ${req.user.name} (${req.user.role})` });
});

// Route accessible to Admin only
app.get('/admin', checkRole(['Admin']), (req, res) => {
    res.status(200).json({ message: `Access granted to ${req.user.name} (${req.user.role})` });
});




const loginFilePath = path.join(__dirname, 'login.json'); // Path to store login data
// const logFilePath = path.join(__dirname, 'log.txt');

// Route to get all users
app.get('/admin/users', checkRole(['Admin']), async (req, res) => {
    try {
      const users = await User.find(); // Assuming Mongoose model User
      res.json({ message: 'Users fetched successfully', users });
    } catch (err) {
      res.status(500).json({ message: 'Failed to fetch users' });
    }
  });
  


// Route to get total user count
app.get('/admin/user-count', async (req, res) => {
    try {
        const totalUsers = await User.countDocuments(); // Reads from your MongoDB collection
        res.status(200).json({ totalUsers });
    } catch (err) {
        console.error("Error fetching user count:", err);
        res.status(500).json({ message: 'Failed to count users' });
    }
});

// GET total storage used by login.json
app.get('/admin/storage-used', async (req, res) => {
    try {
        const nativeDb = mongoose.connection.db;
        const stats = await nativeDb.command({ collStats: 'users' });
        const sizeInKB = stats.storageSize ? (stats.storageSize / 1024).toFixed(2) : '0.00';
        res.status(200).json({ storageUsed: `${sizeInKB} KB` });
    } catch (err) {
        console.error("Error getting storage info:", err);
        res.status(500).json({ message: 'Failed to get storage info from MongoDB' });
    }
});

// Endpoint to count active users
app.get('/admin/active-users', async (req, res) => {
    try {
        const activeUsers = await User.find({ isActive: true }); // Query active users
        res.status(200).json({ activeUsersCount: activeUsers.length });
    } catch (err) {
        console.error("Error fetching active users:", err);
        res.status(500).json({ message: 'Failed to fetch active users from MongoDB' });
    }
});
// Soft delete user (mark as inactive)
app.delete('/admin/delete-user/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        await User.findByIdAndUpdate(userId, { isActive: false });
        res.status(200).json({ message: 'User marked as inactive' });
    } catch (err) {
        console.error("Error marking user as inactive:", err);
        res.status(500).json({ message: 'Failed to delete user' });
    }
});
const router = express.Router();  // Define the router
app.use('/support', router);


//support user

router.get('/queries', async (req, res) => {
    try {
        // Fetch all contacts from MongoDB (contacts collection)
        const contacts = await Contact.find();
        res.status(200).json(contacts);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching contact queries', error: err });
    }
});

module.exports = router;


// Route to post a response for a specific query using email
router.post('/respond/:email', async (req, res) => {
    const email = req.params.email;  // Get the email from the URL parameter
    const { response } = req.body;   // Get the response from the support user

    if (!response) {
        return res.status(400).json({ message: "Response is required" });
    }

    try {
        // Find the contact by email
        const contact = await Contact.findOne({ email });

        if (!contact) {
            return res.status(404).json({ message: "Contact not found" });
        }

        // Create a new response object
        const newResponse = new Response({
            contactId: contact._id,  // Link the response to the contact using the contact's ID
            email: contact.email,    // Store the email of the query being responded to
            response,                // The actual response content
            timestamp: new Date(),   // Current timestamp for when the response was made
        });

        // Save the response in the 'responses' collection
        await newResponse.save();

        // Send a success response back to the frontend
        res.status(200).json({ message: "Response saved successfully" });

    } catch (err) {
        res.status(500).json({ message: 'Error posting the response', error: err });
    }
});



// Register user and store data in MongoDB
app.post('/register_user', async (req, res) => {
    try {
        const { name, age, role, email, password, phone } = req.body;

        // Check if the email already exists in the database
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'Email is already registered' });
        }
            // Validate password length manually (extra safety)
        if (!password || password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long' });
        }
        // Hash password before saving
    const hashedPassword = await bcrypt.hash(password, 10);

        // Create a new user instance
        const newUser = new User({
            name,
            age,
            role,
            email,
            password:hashedPassword,
            phone
        });

        // Save the user to MongoDB
        await newUser.save();

        // Log the registration action (this can be customized to log into a file or something else)
        const logMessage = `${new Date().toISOString()} - New user registered: Name = ${newUser.name}, Email = ${newUser.email}\n`;
        console.log(logMessage); // This can be saved to a file if needed

        res.status(201).json({ message: "User Registered successfully." });
    } catch (error) {
        console.error('Error registering user:', error);
         if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }

        res.status(500).json({ message: 'Error registering user', error });
    }
});

// Login user and validate credentials from MongoDB
app.post('/login_user', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Find user by name and password (NOTE: hashing is recommended instead of plain text)
        const user = await User.findOne({ name: username});

        if (!user) {
            return res.status(400).json({ message: 'Invalid username or password' });
        }

         // Compare password hash
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid username or password' });
    }
        // Set isActive to true when the user logs in
        await User.updateOne({ _id: user._id }, { $set: { isActive: true } });

        // Successful login — redirect based on role
        let redirectTo = '/index.html'; // Default

        if (user.role === 'Admin') {
            redirectTo = '/admin.html';
        } else if (user.role === 'Support') {
            redirectTo = '/support.html';
        }

        res.status(200).json({
            message: 'Login successful',
            redirectTo: redirectTo,
            role: user.role,
            userId: user._id,
            username: user.name
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
});



// GET route to fetch all users
app.get('/users', (req, res) => {
    const users = readJSONFile(loginFilePath); // Read users data from login.json
    res.status(200).json(users); // Send the list of all users as JSON
});

// GET route to fetch a user by ID
app.get('/user/:id', (req, res) => {
    const userId = parseInt(req.params.id); // Get the user ID from URL parameter
    const users = readJSONFile(loginFilePath); // Read users data from login.json

    // Find the user with matching ID
    const user = users.find(u => u.id === userId);

    if (!user) {
        return res.status(404).json({ message: "User not found." }); // If not found, return 404
    }

    res.status(200).json(user); // Send the user as JSON
});

app.delete('/user/:id', async (req, res) => {
    const userId = req.params.id;  // Get the user ID from URL parameter
    console.log("Deleting user with ID:", userId); // Log the ID
    

    // Convert string ID to ObjectId (for MongoDB)
    if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ message: "Invalid user ID." });
    }

    try {
        // Find and delete the user from MongoDB
        const result = await User.findByIdAndDelete(userId);

        if (!result) {
            return res.status(404).json({ message: "User not found." });
        }

        res.status(200).json({ message: "User deleted successfully." });
    } catch (error) {
        console.error('Error deleting user from MongoDB:', error);
        res.status(500).json({ message: "There was an error deleting the user." });
    }
});




const reservationFilePath = path.join(__dirname, 'reservations.json'); // Path to store reservations

// Path to store contacts
const contactsFilePath = path.join(__dirname, 'contacts.json');



function readJSONFile(filePath) {
    const rawData = fs.readFileSync(filePath);
    return JSON.parse(rawData);
}

// Helper function to write to JSON files
function writeJSONFile(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}


app.get("/", (req, res) => {
    res.status(200).send("Home Page...");
});

app.get("/about", (req, res) => {
    res.send("About Page....");
});

// Helper function to read JSON file
function readJSONFile(filePath) {
    const rawData = fs.readFileSync(filePath);
    return JSON.parse(rawData);
}

// Helper function to write to a JSON file
function writeJSONFile(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// Handle GET for home page
app.get("/", (req, res) => {
    res.status(200).send("Home Page...");
});



// Handle reservation post request
app.post('/reservation', async (req, res) => {
    const { name, email, phone, numberOfGuests, reservationDate, reservationTime, tableId, message } = req.body;

    // Validate input
    if (!name || !email || !phone || !numberOfGuests || !reservationDate|| !reservationTime || !tableId) {
        return res.status(400).json({ message: "Please provide all required fields." });
    }

    try {
        // Combine date and time into a single Date object
        const startDateTime = new Date(`${reservationDate}T${reservationTime}`);
        const endDateTime = new Date(startDateTime.getTime() + 2 * 60 * 60 * 1000);
        
        // Check if the table is already booked (overlapping check)
      // Check overlap
        const overlappingReservation = await Reservation.findOne({
            tableId,
            reservationStart: { $lt: endDateTime },
            reservationEnd: { $gt: startDateTime }
        });

        if (overlappingReservation) {
            return res.status(409).json({ message: `Table ${tableId} is already booked for this time slot.` });
        }
        const newReservation = new Reservation({
            name,
            email,
            phone,                // You can save phone if you update your schema
            numberOfGuests,       // Change to 'seats' if needed to match your schema
            // reservationDate,
            // reservationDate: dateTime,
             reservationStart: startDateTime,
            reservationEnd: endDateTime,
            tableId,
            message,              // You might need to add 'message' field to your schema
        });

        // Save the reservation to MongoDB
        await newReservation.save();

        // Send confirmation response
        res.status(201).json({
           message: `Reservation confirmed for Table ${tableId}.`,
            reservation: newReservation
        });
    } catch (error) {
        console.error("Error saving reservation to MongoDB:", error);
        res.status(500).json({ message: "There was an error saving your reservation." });
    }
});


// GET route to fetch all reservations
app.get('/reservations', async (req, res) => {
    try {
        // Fetch all reservations from MongoDB
        const reservations = await Reservation.find();
        res.status(200).json(reservations); // Send the list of all reservations as JSON
    } catch (error) {
        console.error("Error fetching reservations:", error);
        res.status(500).json({ message: "Error retrieving reservations." });
    }
});


// GET route to fetch a reservation by its ID
app.get('/reservation/:id', async (req, res) => {
    const { id } = req.params;

    try {
        // Find reservation by ID
        const reservation = await Reservation.findById(id);

        if (!reservation) {
            return res.status(404).json({ message: "Reservation not found." }); // If not found, return 404
        }

        res.status(200).json(reservation); // Send the reservation as JSON
    } catch (error) {
        console.error("Error fetching reservation:", error);
        res.status(500).json({ message: "Error retrieving reservation." });
    }
});


// DELETE route to remove a reservation by ID
app.delete('/reservation/:id', async (req, res) => {
    const { id } = req.params;

    try {
        // Find and delete the reservation by ID
        const deletedReservation = await Reservation.findByIdAndDelete(id);

        if (!deletedReservation) {
            return res.status(404).json({ message: "Reservation not found." }); // If not found, return 404
        }

        res.status(200).json({ message: "Reservation deleted successfully." }); // Confirmation message
    } catch (error) {
        console.error("Error deleting reservation:", error);
        res.status(500).json({ message: "Error deleting the reservation." });
    }
});


// PUT route to update a reservation by ID
app.put('/reservation/:id', async (req, res) => {
    const { id } = req.params;
    const { name, email, phone, numberOfGuests, reservationDate, message } = req.body;

    // Validate input
    if (!name || !email || !phone || !numberOfGuests || !reservationDate) {
        return res.status(400).json({ message: "Please provide all required fields." });
    }

    try {
        // Find the reservation and update it
        const updatedReservation = await Reservation.findByIdAndUpdate(
            id,
            {
                name,
                email,
                phone,
                numberOfGuests,
                reservationDate,
                message
            },
            { new: true } // Returns the updated document
        );

        if (!updatedReservation) {
            return res.status(404).json({ message: "Reservation not found." });
        }

        res.status(200).json({
            message: "Reservation updated successfully.",
            updatedReservation
        });
    } catch (error) {
        console.error("Error updating reservation:", error);
        res.status(500).json({ message: "Error updating the reservation." });
    }
});


// Contact form POST endpoint
app.post('/contact', async (req, res) => {
    const { name, email, address, message } = req.body;
    // Validate that all fields are provided
    if (!name || !email || !address || !message) {
        return res.status(400).json({ message: 'Please provide all required fields.' });
    }

    try {
        // Create a new contact document
        const newContact = new Contact({
            name,
            email,
            address,
            message
        });

        // Save to MongoDB
        await newContact.save();

        res.status(201).json({
            message: 'Your message has been submitted successfully!'
        });
    } catch (error) {
        console.error("Error saving contact to MongoDB:", error);
        res.status(500).json({ message: "There was an error saving your contact data." });
    }
});



// GET endpoint to retrieve all contacts
app.get('/contacts', async (req, res) => {
    try {
        const contacts = await Contact.find(); // Fetch all from MongoDB
        res.status(200).json(contacts);
    } catch (error) {
        console.error("Error fetching contacts:", error);
        res.status(500).json({ message: "Error retrieving contacts." });
    }
});


// GET endpoint to retrieve a specific contact by ID
app.get('/contact/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const contact = await Contact.findById(id);
        if (!contact) {
            return res.status(404).json({ message: 'Contact not found.' });
        }
        res.status(200).json(contact);
    } catch (error) {
        console.error("Error fetching contact by ID:", error);
        res.status(500).json({ message: "Error retrieving contact." });
    }
});



// DELETE contact by ID
app.delete('/contact/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const deletedContact = await Contact.findByIdAndDelete(id);
        if (!deletedContact) {
            return res.status(404).json({ message: 'Contact not found.' });
        }
        res.status(200).json({ message: 'Contact deleted successfully.' });
    } catch (error) {
        console.error("Error deleting contact:", error);
        res.status(500).json({ message: "Error deleting contact." });
    }
});


app.post('/cart', async (req, res) => {
    // Extract data from request body
    const { name, price, quantity } = req.body;
  
    // Calculate the total price for the item
    const totalPrice = price * quantity;
  
    // Create a new Cart item instance
    const newCartItem = new Cart({
      name,
      price,
      quantity,
      totalPrice
    });
  
    try {
      // Save the new cart item to MongoDB
      const savedItem = await newCartItem.save();
      
      // Send a response with the saved item
      res.status(200).json({
        message: 'Item added to cart successfully.',
        item: savedItem,
      });
    } catch (err) {
      // Handle any errors that occur during the save operation
      res.status(500).json({
        message: 'Error saving item to cart.',
        error: err,
      });
    }
  });


app.get('/cart', async (req, res) => {
    try {
        const cartItems = await Cart.find(); // Fetch from MongoDB
        res.status(200).json(cartItems);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching cart items.', error: err });
    }
});


app.get('/cart/:id', async (req, res) => {
    const itemId = req.params.id; // Get the item ID from the URL params

    try {
        // Find the item by ID in the MongoDB database
        const item = await Cart.findById(itemId);

        if (!item) {
            return res.status(404).json({ message: 'Item not found.' });
        }

        // Send the item as a response
        res.status(200).json(item);
    } catch (err) {
        // Handle any errors that occur during the query
        res.status(500).json({ message: 'Error fetching item from cart.', error: err });
    }
});


// Route to remove item from cart
app.delete('/cart/:id', async (req, res) => {
    const itemId = req.params.id;

    try {
        // Delete the item by ID from the MongoDB database
        const result = await Cart.findByIdAndDelete(itemId);

        if (!result) {
            return res.status(404).json({ message: 'Item not found.' });
        }

        res.status(200).json({ message: 'Item removed from cart successfully.' });
    } catch (err) {
        // Handle any errors that occur during the delete operation
        res.status(500).json({ message: 'Error removing item from cart.', error: err });
    }
});


//update quantity in my cart

app.put('/cart/update/:id', async (req, res) => {
    const itemId = req.params.id;
    const { quantity } = req.body; // Get the new quantity from the request body

    try {
        // Find the item by ID in MongoDB
        const item = await Cart.findById(itemId);

        if (!item) {
            return res.status(404).json({ message: 'Item not found.' });
        }

        // Update the item's quantity
        item.quantity = quantity;
        item.totalPrice = item.price * quantity; // Recalculate total price

        // Save the updated item back to the database
        const updatedItem = await item.save();

        res.status(200).json({ message: 'Item updated successfully', item: updatedItem });
    } catch (err) {
        // Handle any errors during the update operation
        res.status(500).json({ message: 'Error updating item in cart.', error: err });
    }
});



// Route to fetch products, only showing products that are for 'customer' role
app.get('/products', checkRole('Customer'), (req, res) => {
    const filePath = path.join(__dirname, 'menu.json');

    // Read the products data from the file
    fs.readFile(filePath, 'utf8', (err, data) => {
        if (err) {
            return res.status(500).json({ message: 'Error reading products data.' });
        }

        let products = JSON.parse(data || '[]');

        // Filter products based on the user role
        products = products.filter(product => product.role === 'customer');

        // Send the filtered list of products as the response
        res.status(200).json(products);
    });
});

//for sellers and registered users

async function checkRegisteredUser(req, res, next) {
    const userId = req.headers['user-id'];
    console.log(`User ID received in header: ${userId}`);

    if (!userId) {
        return res.status(400).json({ message: "User ID is required." });
    }

    try {
        const user = await User.findById(userId).exec();

        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        if (user.role !== 'Registered User') {
            return res.status(403).json({ message: "Access denied. You are not a registered user." });
        }

        req.user = user; // Attach user data for further use
        next();
    } catch (error) {
        console.error("Database error:", error);
        res.status(500).json({ message: "Error verifying user." });
    }
}

app.get('/mycontacts', async (req, res) => {
    const userId = req.headers['user-id'];
    if (!userId) return res.status(400).json({ message: "User ID header is required." });

    try {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found." });

        if (user.role !== 'Registered User' && user.role !== 'Seller') {
            return res.status(403).json({ message: "Access denied." });
        }

        const contacts = await Contact.find({
            $or: [{ email: user.email }, { name: { $regex: new RegExp(`^${user.name}$`, 'i') } }]
        });

        res.json({ contacts });
    } catch (error) {
        console.error("Error:", error);
        res.status(500).json({ message: "Error fetching contacts." });
    }
});





app.delete('/mycontacts/:id', async (req, res) => {
    const userId = req.headers['user-id'];
    const contactId = req.params.id;

    if (!userId) {
        return res.status(400).json({ message: "User ID header is required." });
    }

    try {
        const user = await User.findById(userId).exec();
        if (!user) return res.status(404).json({ message: "User not found." });

        if (user.role !== 'Registered User' && user.role !== 'Seller') {
            return res.status(403).json({ message: "Access denied." });
        }

        const contact = await Contact.findById(contactId).exec();
        if (!contact) return res.status(404).json({ message: "Contact not found." });

        if (contact.email !== user.email && contact.name.toLowerCase() !== user.name.toLowerCase()) {
            return res.status(403).json({ message: "You can only delete your own contact data." });
        }

        await Contact.findByIdAndDelete(contactId);
        res.status(200).json({ message: "Contact deleted successfully." });
    } catch (err) {
        console.error("Error deleting contact:", err);
        res.status(500).json({ message: "Internal server error." });
    }
});





app.delete('/myreservations/:id', async (req, res) => {
    const reservationId = req.params.id;
    const userId = req.headers['user-id'];

    if (!userId) {
        return res.status(400).json({ message: "User ID header is required." });
    }

    try {
        const user = await User.findById(userId).exec();
        if (!user) return res.status(404).json({ message: "User not found." });

        if (user.role !== 'Registered User' && user.role !== 'Seller') {
            return res.status(403).json({ message: "Access denied." });
        }

        const reservation = await Reservation.findOne({ _id: reservationId, email: user.email }).exec();
        if (!reservation) {
            return res.status(404).json({ message: "Reservation not found or not belonging to user." });
        }

        await Reservation.findByIdAndDelete(reservationId);
        res.status(200).json({ message: "Reservation deleted successfully." });
    } catch (err) {
        console.error("Error deleting reservation:", err);
        res.status(500).json({ message: "Error deleting reservation." });
    }
});



app.put('/mycontacts/:id', async (req, res) => {
    const contactId = req.params.id;
    const userId = req.headers['user-id'];

    if (!userId) {
        return res.status(400).json({ message: "User ID header is required." });
    }

    try {
        const user = await User.findById(userId).exec();
        if (!user) return res.status(404).json({ message: "User not found." });

        if (user.role !== 'Registered User' && user.role !== 'Seller') {
            return res.status(403).json({ message: "Access denied." });
        }

        const contact = await Contact.findById(contactId).exec();
        if (!contact || (contact.email !== user.email && contact.name.toLowerCase() !== user.name.toLowerCase())) {
            return res.status(403).json({ message: "You can only update your own contact." });
        }

        const updatedContact = await Contact.findByIdAndUpdate(contactId, req.body, { new: true });
        res.json({ message: "Contact updated successfully.", contact: updatedContact });
    } catch (err) {
        console.error("Error updating contact:", err);
        res.status(500).json({ message: "Error updating contact." });
    }
});



app.put('/myreservations/:id', async (req, res) => {
    const reservationId = req.params.id;
    const userId = req.headers['user-id'];

    if (!userId) {
        return res.status(400).json({ message: "User ID header is required." });
    }

    try {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found." });

        if (user.role !== 'Registered User' && user.role !== 'Seller') {
            return res.status(403).json({ message: "Access denied." });
        }

        const reservation = await Reservation.findOne({ _id: reservationId, name: user.name });
        if (!reservation) return res.status(404).json({ message: "Reservation not found or not owned by user." });

        Object.assign(reservation, req.body);
        await reservation.save();

        res.json({ message: "Reservation updated successfully.", reservation });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error updating reservation." });
    }
});



async function checkSeller(req, res, next) {
    const userId = req.headers['user-id'];
    console.log(`User ID received in header: ${userId}`);

    if (!userId) {
        return res.status(400).json({ message: "User ID is required." });
    }

    try {
        const user = await User.findById(userId).exec(); // Assuming 'User' is your Mongoose model

        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        if (user.role !== 'Seller') {
            return res.status(403).json({ message: "Access denied. You are not a seller." });
        }

        req.user = user; // Attach user data for further use
        next();
    } catch (error) {
        console.error("Database error:", error);
        res.status(500).json({ message: "Error verifying user." });
    }
}






app.get('/myreservations', async (req, res) => {
    const userId = req.headers['user-id'];
    if (!userId) return res.status(400).json({ message: "User ID header is required." });

    try {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found." });

        if (user.role !== 'Registered User' && user.role !== 'Seller') {
            return res.status(403).json({ message: "Access denied." });
        }

        const reservations = await Reservation.find({
            $or: [{ email: user.email }, { name: { $regex: new RegExp(`^${user.name}$`, 'i') } }]
        });

        res.json({ reservations });
    } catch (error) {
        console.error("Error:", error);
        res.status(500).json({ message: "Error fetching reservations." });
    }
});




// Start the server
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
