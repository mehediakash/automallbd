const path = require("path");
const express = require('express');
const dbconfig = require("./config/dbconfig.js");
require('dotenv').config();

const router = require("./routes");

var cors = require('cors');
const { corsOptions } = require("./config/corsConfig.js");
const errorHandler = require('./utils/errorHandeler.js');

const app = express();

// Connect to the database
dbconfig();

// Centralized CORS middleware (must precede routes and auth middleware)
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

// Middleware to parse incoming JSON bodies
app.use(express.json()); // Make sure this is added to parse JSON in POST/PUT requests
app.use(express.urlencoded({ extended: true })); // For parsing application/x-www-form-urlencoded

// Static file serving for uploads (e.g., photos)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use(router);

// Error handler middleware (should be last)
app.use(errorHandler);

// Start the server
app.listen(8000, () => {
    console.log("Server running on port 8000");
});
