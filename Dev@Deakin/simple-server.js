import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import Stripe from 'stripe';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: '2024-06-20',
});

app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(bodyParser.json());

app.post('/create-checkout-session', async (req, res) => {
  try {
    const { planId = 'premium', customerEmail } = req.body;

    const priceLookup = {
      premium: {
        name: 'DEV@Deakin Premium',
        price: 999,
        currency: 'aud',
      },
    };

    const plan = priceLookup[planId];
    if (!plan) {
      return res.status(400).json({ error: 'Invalid plan selected.' });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      success_url: `${FRONTEND_URL}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${FRONTEND_URL}/pricing`,
      customer_email: customerEmail,
      line_items: [
        {
          price_data: {
            currency: plan.currency,
            product_data: {
              name: plan.name,
            },
            unit_amount: plan.price,
            recurring: {
              interval: 'month',
            },
          },
          quantity: 1,
        },
      ],
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error('Stripe session creation failed:', error);
    res.status(500).json({ error: 'Unable to create checkout session.' });
  }
});

app.get('/confirm-subscription', async (req, res) => {
  try {
    const { session_id: sessionId } = req.query;
    if (!sessionId) {
      return res.status(400).json({ error: 'Missing session_id' });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['subscription', 'customer', 'line_items'],
    });

    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }

    res.json({
      status: session.status,
      customerEmail: session.customer_details?.email,
      subscriptionId: session.subscription?.id || null,
      plan: session?.line_items?.data?.[0]?.price?.product || null,
      currency: session?.currency,
      amountTotal: session?.amount_total,
      created: session?.created,
    });
  } catch (error) {
    console.error('Stripe session confirmation failed:', error);
    res.status(500).json({ error: 'Unable to confirm checkout session.' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
