import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
 
const PaymentSuccess = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, userProfile, updateProfile, refreshUserProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [verifying, setVerifying] = useState(Boolean(searchParams.get('session_id')));
  const sessionId = searchParams.get('session_id');

  const profileSubscription = useMemo(() => userProfile?.subscription || null, [userProfile]);

  useEffect(() => {
    if (!currentUser) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const confirmStripeSession = async () => {
      setSubscription(profileSubscription);
      setLoading(false);

      try {
        if (!sessionId) {
          setVerifying(false);
          return;
        }

        const response = await fetch(`http://localhost:3001/confirm-subscription?session_id=${sessionId}`);
        if (!response.ok) {
          throw new Error('Unable to confirm checkout session.');
        }

        const data = await response.json();
        const purchasedAtIso = data.created
          ? new Date(data.created * 1000).toISOString()
          : new Date().toISOString();

        const subscriptionPayload = {
          planId: 'premium',
          planName: 'Premium Subscription (Monthly)',
          price: data.amountTotal ? (data.amountTotal / 100).toFixed(2) : 9.99,
          currency: data.currency ? data.currency.toUpperCase() : 'USD',
          status: data.status || 'active',
          stripeSubscriptionId: data.subscriptionId || null,
          customerEmail: data.customerEmail || currentUser.email,
          purchasedAt: purchasedAtIso,
        };

        await updateProfile({
          isPremium: true,
          premiumSince: purchasedAtIso,
          subscription: subscriptionPayload,
        });
        await refreshUserProfile();

        if (!cancelled) {
          setSubscription(subscriptionPayload);
          setVerifying(false);
        }
      } catch (error) {
        console.error('PaymentSuccess: unable to confirm subscription', error);
        if (!cancelled) {
          setErrorMessage(error.message || 'We could not verify your subscription.');
          setSubscription(profileSubscription);
          setVerifying(false);
        }
      }
    };

    confirmStripeSession();

    return () => {
      cancelled = true;
    };
  }, [currentUser, sessionId, profileSubscription, updateProfile, refreshUserProfile]);

  const handleGoHome = () => {
    navigate('/');
  };

  const handleViewProfile = () => {
    navigate('/profile');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="min-h-screen bg-slate-50 py-16 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-8 py-12 text-center">
              <h1 className="text-3xl font-bold text-white mb-2">Payment confirmed, but activation pending</h1>
              <p className="text-white/90 text-lg">{errorMessage}</p>
            </div>
            <div className="px-8 py-10 space-y-6">
              <p className="text-slate-600 text-sm">
                If the issue persists, please contact support with your payment receipt. You will be redirected once
                the subscription is verified.
              </p>
              <div className="flex gap-4">
                <button
                  onClick={handleGoHome}
                  className="flex-1 bg-slate-100 text-slate-700 font-semibold py-3 px-6 rounded-xl hover:bg-slate-200 transition-colors"
                >
                  Back to Home
                </button>
                <button
                  onClick={() => navigate('/pricing')}
                  className="flex-1 bg-gradient-to-r from-indigo-600 to-blue-500 text-white font-semibold py-3 px-6 rounded-xl hover:from-indigo-700 hover:to-blue-600 transition-colors"
                >
                  Pricing & Support
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-16 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
          {/* Success Header */}
          <div className="bg-gradient-to-r from-emerald-500 to-green-500 px-8 py-12 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/10 rounded-full mb-6">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Payment Successful!</h1>
            <p className="text-white/90 text-lg">Your premium subscription is now active</p>
          </div>

          <div className="px-8 py-10">
            {verifying && (
              <div className="mb-6 rounded-2xl bg-indigo-50 border border-indigo-100 px-4 py-3 text-sm text-indigo-700">
                Finalising your subscription… hang tight while we confirm with Stripe.
              </div>
            )}

            {/* Subscription Details */}
            {subscription && (
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-slate-900 mb-6">Subscription Details</h2>
                <div className="bg-slate-50 rounded-2xl border border-slate-100 p-6">
                  <div className="grid gap-4">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Plan:</span>
                      <span className="font-semibold text-slate-900">{subscription.planName}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Amount Paid:</span>
                      <span className="font-semibold text-slate-900">
                        {subscription.currency ? subscription.currency : 'USD'} ${subscription.price}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Status:</span>
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 capitalize">
                        {subscription.status || 'active'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Purchase Date:</span>
                      <span className="font-semibold text-slate-900">
                        {new Date(subscription.purchasedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Features Unlocked */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-slate-900 mb-6">Premium Features Unlocked</h2>
              <div className="grid gap-3">
                {[
                  'Unlimited posts and questions',
                  'Priority support with 24/7 assistance',
                  'Advanced code editor with syntax highlighting',
                  'Custom themes and personalized banners',
                  'Analytics dashboard with insights',
                  'Ad-free experience',
                  'Custom profile badges and achievements',
                  'Early access to new features and beta testing'
                ].map((feature, index) => (
                  <div key={index} className="flex items-center text-sm text-slate-600">
                    <svg className="w-5 h-5 text-emerald-500 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    {feature}
                  </div>
                ))}
              </div>
            </div>

            {/* Next Steps */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-slate-900 mb-4">What's Next?</h2>
              <div className="bg-indigo-50 rounded-2xl border border-indigo-100 p-6">
                <p className="text-slate-700 mb-4">
                  Welcome to the premium community! You now have access to all premium features.
                  Start exploring the enhanced tools and features available to you.
                </p>
                <div className="text-sm text-slate-600">
                  <p>• Check out the analytics dashboard in your profile</p>
                  <p>• Customize your profile with premium themes</p>
                  <p>• Explore advanced code editing features</p>
                  <p>• Join priority support channels</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={handleGoHome}
                className="flex-1 bg-slate-100 text-slate-700 font-semibold py-3 px-6 rounded-xl hover:bg-slate-200 transition-colors"
              >
                Browse Articles
              </button>
              <button
                onClick={handleViewProfile}
                className="flex-1 bg-gradient-to-r from-indigo-600 to-blue-500 text-white font-semibold py-3 px-6 rounded-xl hover:from-indigo-700 hover:to-blue-600 transition-colors"
              >
                View My Profile
              </button>
            </div>

            {/* Support */}
            <div className="mt-8 text-center">
              <p className="text-sm text-slate-500">
                Need help? Contact our{' '}
                <a href="#" className="text-indigo-600 hover:text-indigo-700 font-medium">
                  support team
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
