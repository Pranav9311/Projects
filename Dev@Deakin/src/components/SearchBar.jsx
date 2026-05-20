import React from 'react';
import useSearchBar from '../hooks/useSearchBar';

const SearchBar = () => {
  const {
    query,
    handleChange,
    handleKeyDown,
    handleSubmit,
    error,
  } = useSearchBar();

  return (
    <div className="bg-gray-50 py-8 border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-8">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <div className="flex gap-4 items-center bg-white p-4 rounded-lg shadow-sm">
            <input
              type="search"
              placeholder="Search for articles, tutorials, developers..."
              value={query}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              className="flex-1 border border-gray-300 px-3 py-3 rounded text-base focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
              aria-label="Search for posts"
            />
            <button
              type="submit"
              className="bg-indigo-500 text-white px-6 py-3 rounded font-medium hover:bg-indigo-600 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Search
            </button>
          </div>
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
};

export default SearchBar;