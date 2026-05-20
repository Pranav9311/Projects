import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import sgMail from '@sendgrid/mail';

// Initialize express app
const app = express();
const PORT = process.env.PORT || 3001; // Changed to 3001 to avoid conflict with React

// Enhanced CORS configuration
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Log requests
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Set SendGrid API Key
if (!process.env.SENDGRID_API_KEY) {
  console.error('ERROR: SENDGRID_API_KEY is not set in environment variables');
  process.exit(1);
}

const SENDER_EMAIL = process.env.SENDER_EMAIL || 'noreply@example.com';
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

// In-memory store (replace with database in production)
const subscribers = new Set();

// Subscribe endpoint with enhanced error handling
app.post('/api/subscribe', async (req, res) => {
  console.log('Subscription request received:', req.body);
  
  try {
    const { email } = req.body;
    
    // Validate email
    if (!email) {
      console.log('No email provided');
      return res.status(400).json({ 
        success: false, 
        message: 'Email is required' 
      });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      console.log('Invalid email format:', email);
      return res.status(400).json({ 
        success: false, 
        message: 'Please provide a valid email address' 
      });
    }

    // Add to subscribers list
    subscribers.add(email);
    console.log('New subscription added:', email);
    
    // Prepare email
    const msg = {
      to: email,
      from: SENDER_EMAIL,
      subject: 'Welcome to Our Newsletter!',
      text: `Thank you for subscribing to our newsletter!\n\nYou'll receive our latest updates and news.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Welcome to Our Newsletter! 🎉</h2>
          <p>Thank you for subscribing to our newsletter!</p>
          <p>You'll receive our latest updates, news, and exclusive content.</p>
          <p>If you didn't subscribe, please ignore this email.</p>
          <p>Best regards,<br>The Team</p>
        </div>
      `,
    };

    // Force disable SendGrid sandbox mode
    msg.mailSettings = { sandboxMode: { enable: false } };
    console.log('SendGrid sandbox mode FORCIBLY DISABLED for this request');

    // Send email
    try {
      await sgMail.send(msg);
      console.log('Welcome email sent to:', email);
      
      return res.status(200).json({ 
        success: true, 
        message: 'Thank you for subscribing to our newsletter!' 
      });
      
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
      if (emailError.response) {
        console.error('SendGrid response:', emailError.response.body);
      }
      
      return res.status(500).json({
        success: false,
        message: 'Subscription received, but we encountered an issue sending the confirmation email.',
        error: emailError.message
      });
    }
    
  } catch (error) {
    console.error('Unexpected error in subscription:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'An unexpected error occurred',
      error: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start server
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`📧 SendGrid Sender Email: ${SENDER_EMAIL}`);
  console.log('Environment:', process.env.NODE_ENV || 'development');
  console.log('Press Ctrl+C to stop the server\n');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
  server.close(() => process.exit(1));
});
