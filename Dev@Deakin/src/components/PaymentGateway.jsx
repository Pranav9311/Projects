import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const plans = { 
  premium: {
    id: 'premium',
    name: 'Premium Subscription (Monthly)',
    priceLabel: '$9.99',
    amount: 9.99
  },
  free: {
    id: 'free',
    name: 'Free Plan',
    priceLabel: '$0.00',
    amount: 0
  }
};

const PaymentGateway = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, isPremium } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedPlan = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const planKey = params.get('plan') || 'premium';
    return plans[planKey] || plans.premium;
  }, [location.search]);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login', { state: { from: location.pathname + location.search } });
    } else {
      setFormData((prev) => ({ ...prev, email: currentUser.email || '' }));
    }
  }, [currentUser, navigate, location.pathname, location.search]);

  useEffect(() => {
    if (isPremium) {
      setSuccess('You already have an active premium subscription.');
    } else {
      setSuccess('');
    }
  }, [isPremium]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!currentUser) {
      setError('Please log in to complete the payment.');
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }

    if (isPremium) {
      setError('Your account is already premium.');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch('http://localhost:3000/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planId: selectedPlan.id,
          customerEmail: formData.email || currentUser.email,
        }),
      });

      if (!response.ok) {
        throw new Error('Unable to start checkout.');
      }

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error('Invalid checkout session response.');
      }
    } catch (submitError) {
      setError('Unable to process payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen px-4 py-16">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-500 to-blue-500 px-8 py-10">
            <div className="flex items-center space-x-4">
              <div className="bg-white/10 rounded-full p-3 text-white text-2xl">💳</div>
              <div>
                <p className="text-white/80 text-sm">Complete Your Payment</p>
                <h1 className="text-3xl font-semibold text-white">Upgrade to Premium</h1>
              </div>
            </div>
          </div>

          <form className="px-8 py-10 space-y-8" onSubmit={handleSubmit}>
            {error && <div className="rounded-xl bg-red-100 border border-red-200 text-red-700 px-4 py-3 text-sm">{error}</div>}
            {success && <div className="rounded-xl bg-emerald-100 border border-emerald-200 text-emerald-700 px-4 py-3 text-sm">{success}</div>}

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Plan Summary</h2>
              <div className="bg-slate-50 rounded-2xl border border-slate-100 p-6">
                <div className="flex justify-between items-center text-sm text-slate-600 mb-3">
                  <span>Plan selected</span>
                  <span className="font-semibold text-slate-900">{selectedPlan.name}</span>
                </div>
                <div className="flex justify-between items-center text-sm text-slate-600 mb-3">
                  <span>Amount</span>
                  <span className="font-semibold text-slate-900">{selectedPlan.priceLabel}</span>
                </div>
                <div className="text-xs text-slate-500">
                  Payments are processed securely via Stripe. You will be redirected to complete payment.
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Billing Email</h2>
              <div className="grid gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Email</label>
                  <input
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
              </div>
            </section>

            {!isPremium && (
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-indigo-600 to-blue-500 text-white font-semibold py-3 rounded-xl shadow-md hover:from-indigo-700 hover:to-blue-600 transition disabled:opacity-60"
                disabled={loading}
              >
                {loading ? 'Redirecting…' : 'Proceed to Secure Checkout'}
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default PaymentGateway;
