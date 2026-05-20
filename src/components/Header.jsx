import React, { useMemo, useState } from 'react';
import { FiMenu, FiX, FiSearch, FiFilePlus, FiHelpCircle, FiXCircle, FiLogOut, FiCreditCard, FiBarChart2, FiUser } from 'react-icons/fi';
import { FaDev, FaCrown } from 'react-icons/fa';
import { GiWateringCan } from 'react-icons/gi';
import { Link, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import useSearchBar from '../hooks/useSearchBar';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const navigate = useNavigate();
  const { currentUser, isPremium, userProfile } = useAuth();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const {
    query,
    handleChange,
    handleKeyDown,
    handleSubmit,
    clear,
    error,
  } = useSearchBar({
    onSearch: (term, destination) => {
      navigate(destination);
      setIsSearchFocused(false);
    },
  });

  const navLinks = [
    { name: 'Create Post', icon: <FiFilePlus className="mr-2" />, path: '/create-post' },
    { name: 'Find Question', icon: <FiHelpCircle className="mr-2" />, path: '/find-question' },
    { name: 'Pricing', icon: <FiCreditCard className="mr-2" />, path: '/pricing' },
    { name: '🌿 Plant', icon: null, path: '/plant-dashboard' },
    ...(isPremium
      ? [{ name: 'Analytics', icon: <FiBarChart2 className="mr-2" />, path: '/analytics' }]
      : []),
  ];

  const clearSearch = () => {
    clear();
    setIsSearchFocused(false);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const initials = useMemo(() => {
    if (!currentUser) return '';
    const name = userProfile?.firstName || currentUser.displayName || currentUser.email || '';
    const parts = name.split(' ').filter(Boolean);
    if (parts.length === 0) {
      return name.slice(0, 2).toUpperCase();
    }
    return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join('');
  }, [currentUser, userProfile]);

  const closeProfileMenu = () => setIsProfileOpen(false);

  return (
    <header className="bg-white/90 backdrop-blur-sm border-b border-gray-100 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo and main navigation */}
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0 flex items-center">
              <FaDev className="h-8 w-8 text-indigo-600" />
              <span className="ml-2 text-xl font-bold bg-gradient-to-r from-indigo-600 to-blue-500 bg-clip-text text-transparent">
                DEV@Deakin
              </span>
            </Link>
            <nav className="hidden md:ml-8 md:flex md:space-x-8">
              {navLinks.map((item) => (
                <Link
                  key={item.name}
                  to={item.path}
                  className="inline-flex items-center px-1 pt-1 border-b-2 border-transparent text-sm font-medium text-gray-700 hover:text-indigo-600 hover:border-indigo-500 transition-colors"
                >
                  {item.icon}
                  {item.name}
                </Link>
              ))}
            </nav>
          </div>

          {/* Search and auth */}
          <div className="flex items-center">
            <div className="flex-1 flex items-center justify-center px-2 lg:ml-6 lg:justify-end">
              <div className={`max-w-lg w-full transition-all duration-200 ${isSearchFocused ? 'lg:w-96' : 'lg:w-64'}`}>
                <form onSubmit={handleSubmit} className="space-y-1">
                  <label htmlFor="search" className="sr-only">
                    Search developers, jobs, and more
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FiSearch className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      id="search"
                      name="search"
                      className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-all duration-200"
                      placeholder="Search posts, questions..."
                      type="search"
                      value={query}
                      onChange={handleChange}
                      onKeyDown={handleKeyDown}
                      onFocus={() => setIsSearchFocused(true)}
                      onBlur={() => setIsSearchFocused(false)}
                      aria-label="Search"
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? 'header-search-error' : undefined}
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={clearSearch}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                        aria-label="Clear search"
                      >
                        <FiXCircle className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                  {error && (
                    <p id="header-search-error" className="text-xs text-red-600">
                      {error}
                    </p>
                  )}
                </form>
              </div>
            </div>

            <div className="ml-4 flex-shrink-0 flex items-center space-x-4 relative">
              {currentUser ? (
                <>
                  <button
                    onClick={() => setIsProfileOpen((open) => !open)}
                    className={`flex items-center gap-3 px-3 py-1.5 rounded-full border transition-shadow ${
                      isPremium
                        ? 'border-indigo-200 bg-gradient-to-r from-indigo-50 to-blue-50 shadow-sm'
                        : 'border-slate-200 bg-white shadow'
                    }`}
                  >
                    <div
                      className={`relative flex items-center justify-center w-10 h-10 rounded-full font-semibold text-sm ${
                        isPremium
                          ? 'bg-gradient-to-br from-indigo-600 to-blue-500 text-white shadow-lg'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {initials || <FiUser />}
                      {isPremium && (
                        <span className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 rounded-full bg-amber-400 text-white text-xs shadow">
                          <FaCrown />
                        </span>
                      )}
                    </div>
                    <div className="text-left">
                      <p className="text-xs text-slate-500">Signed in as</p>
                      <p className="text-sm font-semibold text-slate-800 truncate max-w-[140px]">
                        {userProfile?.firstName ? `${userProfile.firstName} ${userProfile.lastName || ''}`.trim() : currentUser.email}
                      </p>
                    </div>
                  </button>
                  {isProfileOpen && (
                    <div className="absolute right-0 top-14 w-64 bg-white border border-slate-100 rounded-2xl shadow-xl py-3 z-30">
                      <div className="px-4 pb-3">
                        <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">Account</p>
                        <p className="text-sm font-semibold text-slate-800">
                          {userProfile?.firstName ? `${userProfile.firstName} ${userProfile.lastName || ''}`.trim() : currentUser.email}
                        </p>
                        <p className="text-xs text-slate-400">{currentUser.email}</p>
                        {isPremium && (
                          <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold px-3 py-1">
                            <FaCrown /> Premium member
                          </div>
                        )}
                      </div>
                      <div className="border-t border-slate-100" />
                      <nav className="py-2">
                        <button
                          onClick={() => {
                            navigate('/profile');
                            closeProfileMenu();
                          }}
                          className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3"
                        >
                          <FiUser />
                          View profile
                        </button>
                        <button
                          onClick={() => {
                            navigate('/pricing');
                            closeProfileMenu();
                          }}
                          className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3"
                        >
                          <FiCreditCard />
                          Manage plan
                        </button>
                      </nav>
                      <div className="border-t border-slate-100" />
                      <button
                        onClick={async () => {
                          closeProfileMenu();
                          await handleLogout();
                        }}
                        className="w-full px-4 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-3"
                      >
                        <FiLogOut />
                        Sign out
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <button
                    onClick={() => navigate('/login')}
                    className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-indigo-600 transition-colors"
                  >
                    Log in
                  </button>
                  <button
                    onClick={() => navigate('/register')}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
                  >
                    Sign up
                  </button>
                </>
              )}
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden flex items-center ml-4">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-indigo-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500"
              >
                <span className="sr-only">Open main menu</span>
                {isMenuOpen ? (
                  <FiX className="block h-6 w-6" />
                ) : (
                  <FiMenu className="block h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="md:hidden">
          <div className="pt-2 pb-3 space-y-1 bg-white">
            {navLinks.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className="flex items-center pl-3 pr-4 py-2 border-l-4 border-transparent text-base font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-800"
                onClick={() => setIsMenuOpen(false)}
              >
                {item.icon}
                {item.name}
              </Link>
            ))}
            <div className="pt-4 pb-3 border-t border-gray-200">
              <div className="space-y-1 px-4">
                {currentUser ? (
                  <>
                    <button
                      onClick={() => {
                        navigate('/profile');
                        setIsMenuOpen(false);
                      }}
                      className="flex items-center gap-3 px-4 py-2 text-base font-medium text-slate-700 hover:bg-slate-100 rounded-md"
                    >
                      <span
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-full text-xs font-semibold ${
                          isPremium ? 'bg-gradient-to-br from-indigo-600 to-blue-500 text-white' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {initials || <FiUser />}
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-slate-800">
                          {userProfile?.firstName ? `${userProfile.firstName} ${userProfile.lastName || ''}`.trim() : currentUser.email}
                        </span>
                        <span className="block text-xs text-slate-400">View profile</span>
                      </span>
                    </button>
                    {isPremium && (
                      <div className="flex items-center gap-2 px-4 py-2 text-sm text-amber-600">
                        <FaCrown /> Premium member
                      </div>
                    )}
                    <button
                      onClick={handleLogout}
                      className="block w-full text-left px-4 py-2 text-base font-medium text-red-600 hover:bg-red-50 rounded-md"
                    >
                      <FiLogOut className="inline mr-2" />
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        navigate('/login');
                        setIsMenuOpen(false);
                      }}
                      className="block w-full text-left px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-100 rounded-md"
                    >
                      Log in
                    </button>
                    <button
                      onClick={() => {
                        navigate('/register');
                        setIsMenuOpen(false);
                      }}
                      className="block w-full text-left px-4 py-2 text-base font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-md"
                    >
                      Sign up
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;