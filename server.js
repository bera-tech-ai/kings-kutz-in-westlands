const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const BARBER_PHONE = '254722334455';

// Ensure data directory and bookings file exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(BOOKINGS_FILE)) {
  fs.writeFileSync(BOOKINGS_FILE, '[]', 'utf-8');
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// POST /api/book - handle booking
app.post('/api/book', (req, res) => {
  try {
    const { service, date, time, name, phone } = req.body;

    // Validate all required fields
    if (!service || !date || !time || !name || !phone) {
      return res.status(400).json({
        success: false,
        error: 'All fields are required: service, date, time, name, phone'
      });
    }

    // Validate service is one of the offered services
    const validServices = [
      'haircut',
      'haircut + beard',
      'kids cut',
      'hot towel shave',
      'hair dye'
    ];

    const serviceLower = service.toLowerCase().trim();
    const isValidService = validServices.some(
      s => s.toLowerCase() === serviceLower
    );

    if (!isValidService) {
      return res.status(400).json({
        success: false,
        error: 'Invalid service. Accepted services: ' + validServices.join(', ')
      });
    }

    // Validate phone number (basic validation)
    const phoneRegex = /^\+?[\d\s\-()]{7,20}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid phone number format'
      });
    }

    // Validate date format (simple YYYY-MM-DD check)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      return res.status(400).json({
        success: false,
        error: 'Date must be in YYYY-MM-DD format'
      });
    }

    // Validate time format (HH:MM)
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!timeRegex.test(time)) {
      return res.status(400).json({
        success: false,
        error: 'Time must be in HH:MM format (24-hour)'
      });
    }

    // Create booking entry
    const booking = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      service: service.toLowerCase().trim(),
      date,
      time,
      name: name.trim(),
      phone: phone.trim(),
      timestamp: new Date().toISOString()
    };

    // Read existing bookings
    let bookings = [];
    try {
      const data = fs.readFileSync(BOOKINGS_FILE, 'utf-8');
      bookings = JSON.parse(data);
    } catch (err) {
      bookings = [];
    }

    // Append new booking
    bookings.push(booking);

    // Write back to file
    fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(bookings, null, 2), 'utf-8');

    // Construct WhatsApp message
    const message = `New booking at Kings Kutz!\nName: ${booking.name}\nPhone: ${booking.phone}\nService: ${booking.service}\nDate: ${booking.date}\nTime: ${booking.time}`;

    // Encode message for URL
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${BARBER_PHONE}?text=${encodedMessage}`;

    // Return success response
    return res.json({
      success: true,
      whatsappUrl: whatsappUrl
    });

  } catch (error) {
    console.error('Booking error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error. Please try again later.'
    });
  }
});

// Serve index.html for all unmatched routes (SPA support)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Kings Kutz Barbershop server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});