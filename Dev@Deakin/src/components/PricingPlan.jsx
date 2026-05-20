import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
  
const plans = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    cadence: 'Forever free',
    badge: null,
    features: [
      'Access to basic posts and articles',
      'Community support',
      'Limited code snippets',
      'Standard themes',
      'Basic profile customization'
    ]
  },
  {
    id: 'premium',
    name: 'Premium',
    price: '$9.99',
    cadence: 'Per month, billed monthly',
    badge: 'Most Popular',
    features: [
      'Unlimited posts and questions',
      'Priority support with 24/7 assistance',
      'Advanced code editor with syntax highlighting',
      'Custom themes and personalized banners',
      'Analytics dashboard with insights',
      'Ad-free experience',
      'Custom profile badges and achievements',
      'Early access to new features and beta testing'
    ]
  }
];

const PricingPlan = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, isPremium, updateProfile, refreshUserProfile } = useAuth();
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [error, setError] = useState('');
  const [downgrading, setDowngrading] = useState(false);

  const currentPlanId = useMemo(() => (isPremium ? 'premium' : 'free'), [isPremium]);

  const handleUpgrade = async () => {
    setError('');
    const target = '/pricing';
    if (!currentUser) {
      navigate('/login', { state: { from: target } });
      return;
    }

    try {
      setLoadingPlan(true);
      const response = await fetch('http://localhost:3001/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planId: 'premium',
          customerEmail: currentUser.email,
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
    } catch (upgradeError) {
      console.error(upgradeError);
      setError(upgradeError.message || 'Something went wrong starting the checkout.');
    } finally {
      setLoadingPlan(false);
    }
  };

  const handleDowngrade = async () => {
    setError('');
    if (!currentUser) {
      navigate('/login', { state: { from: '/pricing' } });
      return;
    }

    try {
      setDowngrading(true);
      await updateProfile({
        isPremium: false,
        premiumSince: null,
        subscription: null,
      });
      await refreshUserProfile();
    } catch (downgradeError) {
      console.error(downgradeError);
      setError(downgradeError.message || 'Unable to downgrade right now.');
    } finally {
      setDowngrading(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen px-4 py-16">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <div className="inline-flex items-center bg-white shadow-sm rounded-full px-5 py-2 mb-6">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xl font-semibold">
              <span role="img" aria-label="plan">💼</span>
            </div>
            <div className="text-left ml-3">
              <p className="text-sm font-semibold text-indigo-600">Choose Your Plan</p>
              <p className="text-sm text-slate-500">Unlock premium features and enhance your experience</p>
            </div>
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-4">Flexible pricing for every developer</h1>
          <p className="text-lg text-slate-500">
            Pick the plan that matches your goals. Upgrade anytime for more power and personalized insights.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative bg-white rounded-3xl shadow-lg border ${
                plan.id === 'premium' ? 'border-indigo-200 ring-2 ring-indigo-100' : 'border-slate-100'
              } p-8 flex flex-col`}
            >
              {plan.badge && (
                <span className="absolute top-6 right-6 inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-600">
                  {plan.badge}
                </span>
              )}
              <div className="mb-6">
                <h2 className="text-2xl font-semibold text-slate-900 mb-2">{plan.name}</h2>
                <p className="text-sm text-slate-500">{plan.cadence}</p>
              </div>
              <div className="text-4xl font-bold text-slate-900 mb-8">{plan.price}</div>
              <ul className="space-y-4 mb-10 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start text-sm text-slate-600">
                    <span className={`mr-3 mt-1 text-lg ${plan.id === 'premium' ? 'text-indigo-500' : 'text-emerald-500'}`}>
                      •
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              {plan.id === currentPlanId ? (
                <div className="w-full rounded-full bg-indigo-100 text-indigo-600 font-semibold py-3 text-center">
                  Current Plan
                </div>
              ) : plan.id === 'free' && isPremium ? (
                <button
                  onClick={handleDowngrade}
                  disabled={downgrading}
                  className="w-full rounded-full bg-slate-200 text-slate-700 font-semibold py-3 shadow-md hover:bg-slate-300 transition disabled:opacity-60"
                >
                  {downgrading ? 'Downgrading…' : 'Downgrade to Free'}
                </button>
              ) : (
                <button
                  onClick={handleUpgrade}
                  disabled={loadingPlan}
                  className="w-full rounded-full bg-gradient-to-r from-indigo-600 to-blue-500 text-white font-semibold py-3 shadow-md hover:from-indigo-700 hover:to-blue-600 transition disabled:opacity-60"
                >
                  {loadingPlan ? 'Redirecting…' : 'Upgrade to Premium'}
                </button>
              )}
            </div>
          ))}
        </div>

        {error && (
          <div className="mt-8 max-w-lg mx-auto rounded-2xl bg-red-50 border border-red-100 text-red-700 px-4 py-3 text-sm text-center">
            {error}
          </div>
        )}
      </div>
    </div>
  );
};

export default PricingPlan;
