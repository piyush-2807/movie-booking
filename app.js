const express = require('express');
const cookieParser = require("cookie-parser");

const app = express();
require("dotenv").config();
const cors = require('cors');
const movieRoutes = require("./routes/movieRoutes");
const authRoutes = require("./routes/authRoutes");
const showRoutes = require("./routes/showRoutes");
const verifyJWT = require("./middleware/verifyJWT");
const bookingRoutes = require("./routes/bookingRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true, // Required if sending cookies or Authorization headers
}));

app.use(express.json());
app.use(cookieParser());
app.use("/auth",authRoutes);
app.use("/api/movies",movieRoutes);
app.use("/api/shows",verifyJWT,showRoutes);
app.use("/api/bookings",verifyJWT,bookingRoutes);
app.use("/api/payments",verifyJWT,paymentRoutes);
app.use(require("./middleware/errorHandler"));
module.exports = app;