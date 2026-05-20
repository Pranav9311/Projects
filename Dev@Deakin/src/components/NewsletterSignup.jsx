import React, { useState, useEffect } from 'react';

const NewsletterSignup = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); // 'success' or 'error'
  const [isServerOnline, setIsServerOnline] = useState(true);
  
  // Check if server is online
  useEffect(() => {
    const checkServerStatus = async () => {
      try {
        const response = await fetch('http://localhost:3001/api/health');
        setIsServerOnline(response.ok);
      } catch (error) {
        console.error('Server is not running:', error);
        setIsServerOnline(false);
      }
    };
    
    checkServerStatus();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isServerOnline) {
      setMessage('Our subscription service is currently unavailable. Please try again later.');
      setMessageType('error');
      return;
    }

    if (!email) {
      setMessage('Please enter your email address');
      setMessageType('error');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setMessage('Please enter a valid email address');
      setMessageType('error');
      return;
    }

    setIsLoading(true);
    setMessage('');

    try {
      const response = await fetch('http://localhost:3001/api/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
        credentials: 'include'
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to subscribe');
      }

      setMessage(data.message || '🎉 Thank you for subscribing to our newsletter!');
      setMessageType('success');
      setEmail('');
    } catch (error) {
      console.error('Subscription error:', error);
      setMessage(error.message || '⚠️ Email delivery may have failed. Please check your inbox and spam folder. If you don\'t see the email, try again or contact support.');
      setMessageType('error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white py-16 text-center">
      <div className="max-w-3xl mx-auto px-8">
        <h2 className="text-4xl font-bold mb-4">
          SIGN UP FOR OUR DAILY INSIDER
        </h2>
        <p className="text-xl mb-8 opacity-90">
          Get the latest articles and tutorials delivered to your inbox every morning
        </p>

        {message && (
          <div className={`mb-6 p-4 rounded-lg text-sm whitespace-pre-line ${
            messageType === 'success'
              ? 'bg-green-100 text-green-800 border border-green-300'
              : 'bg-red-100 text-red-800 border border-red-300'
          }`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4 max-w-lg mx-auto">
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
            className="flex-1 px-4 py-4 rounded text-gray-800 text-base focus:outline-none focus:ring-4 focus:ring-white/30 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="bg-white text-indigo-500 px-8 py-4 rounded font-bold text-base hover:bg-gray-100 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Subscribing...' : 'Subscribe'}
          </button>
        </form>
      </div>
    </section>
  );
};

export default NewsletterSignup;