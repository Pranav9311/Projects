import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Shared search bar logic used by both the navigation and dashboard search inputs.
 * Handles local state, validation, and navigation to the search results page.
 */
const useSearchBar = ({ onSearch, clearOnSubmit = true } = {}) => {
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const triggerSearch = useCallback(() => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      setError('Please enter a search term.');
      return false;
    }

    const encodedQuery = encodeURIComponent(trimmedQuery);
    const destination = `/search?q=${encodedQuery}`;

    if (typeof onSearch === 'function') {
      onSearch(trimmedQuery, destination);
    } else {
      navigate(destination);
    }

    if (clearOnSubmit) {
      setQuery('');
    }

    setError('');
    return true;
  }, [clearOnSubmit, navigate, onSearch, query]);

  const handleSubmit = useCallback(
    (event) => {
      event?.preventDefault?.();
      triggerSearch();
    },
    [triggerSearch]
  );

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        triggerSearch();
      }
    },
    [triggerSearch]
  );

  const handleChange = useCallback(
    (event) => {
      setQuery(event.target.value);
      if (error) {
        setError('');
      }
    },
    [error]
  );

  const clear = useCallback(() => {
    setQuery('');
    setError('');
  }, []);

  return {
    query,
    handleChange,
    handleKeyDown,
    handleSubmit,
    triggerSearch,
    clear,
    error,
  };
};

export default useSearchBar;
