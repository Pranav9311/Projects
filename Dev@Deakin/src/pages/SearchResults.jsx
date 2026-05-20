import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { searchContent } from '../services/searchService';
import { FiBookOpen, FiFileText, FiTag } from 'react-icons/fi';

const SearchResults = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [results, setResults] = useState({ articles: [], tutorials: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    if (!query) {
      setResults({ articles: [], tutorials: [] });
      return () => {};
    }

    const runSearch = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await searchContent(query);
        if (isMounted) {
          setResults(data);
        }
      } catch (err) {
        console.error('Search failed', err);
        if (isMounted) {
          setError('Something went wrong while searching. Please try again.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    runSearch();

    return () => {
      isMounted = false;
    };
  }, [query]);

  return (
    <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          Search Results for: <span className="text-indigo-600">"{query}"</span>
        </h1>

        {loading && (
          <div className="bg-white shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6 text-gray-500">Searching...</div>
          </div>
        )}

        {!loading && error && (
          <div className="bg-white shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6 text-red-600">{error}</div>
          </div>
        )}

        {!loading && !error && !query && (
          <div className="bg-white shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <p className="text-gray-500">Please enter a search term to see results.</p>
            </div>
          </div>
        )}

        {!loading && !error && query && results.articles.length === 0 && results.tutorials.length === 0 && (
          <div className="bg-white shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6 text-gray-500">
              No results found. Try adjusting your search terms.
            </div>
          </div>
        )}

        {!loading && !error && (results.articles.length > 0 || results.tutorials.length > 0) && (
          <div className="space-y-10">
            {results.articles.length > 0 && (
              <section>
                <header className="flex items-center mb-6">
                  <div className="mr-3 p-2 rounded-full bg-indigo-100 text-indigo-600">
                    <FiBookOpen />
                  </div>
                  <h2 className="text-xl font-semibold text-gray-900">Articles</h2>
                </header>
                <div className="grid gap-6 md:grid-cols-2">
                  {results.articles.map((article) => (
                    <article key={article.id} className="bg-white shadow-sm rounded-lg border border-gray-100 overflow-hidden">
                      {article.image && (
                        <img src={article.image} alt={article.title} className="h-40 w-full object-cover" loading="lazy" />
                      )}
                      <div className="p-5">
                        <h3 className="text-lg font-semibold text-gray-900">{article.title}</h3>
                        {article.summary && <p className="text-gray-600 mt-2 text-sm">{article.summary}</p>}
                        {article.tags?.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-4">
                            {article.tags.map((tag) => (
                              <span key={tag} className="inline-flex items-center px-2 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-medium">
                                <FiTag className="mr-1" />
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {results.tutorials.length > 0 && (
              <section>
                <header className="flex items-center mb-6">
                  <div className="mr-3 p-2 rounded-full bg-emerald-100 text-emerald-600">
                    <FiFileText />
                  </div>
                  <h2 className="text-xl font-semibold text-gray-900">Tutorials</h2>
                </header>
                <div className="grid gap-6 md:grid-cols-2">
                  {results.tutorials.map((tutorial) => (
                    <article key={tutorial.id} className="bg-white shadow-sm rounded-lg border border-gray-100 overflow-hidden">
                      {tutorial.image && (
                        <img src={tutorial.image} alt={tutorial.title} className="h-40 w-full object-cover" loading="lazy" />
                      )}
                      <div className="p-5">
                        <h3 className="text-lg font-semibold text-gray-900">{tutorial.title}</h3>
                        {tutorial.summary && <p className="text-gray-600 mt-2 text-sm">{tutorial.summary}</p>}
                        <div className="mt-3 text-sm text-gray-500 space-y-1">
                          {tutorial.duration && <p>⏱️ {tutorial.duration}</p>}
                          {tutorial.level && <p>📘 Level: {tutorial.level}</p>}
                          {tutorial.students && <p>👥 {tutorial.students} students</p>}
                        </div>
                        {tutorial.tags?.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-4">
                            {tutorial.tags.map((tag) => (
                              <span key={tag} className="inline-flex items-center px-2 py-1 rounded-full bg-emerald-50 text-emerald-600 text-xs font-medium">
                                <FiTag className="mr-1" />
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
    </main>
  );
};

export default SearchResults;
