import React, { useEffect, useMemo, useState } from 'react';
import { FiBookOpen, FiClock, FiTag, FiSearch } from 'react-icons/fi';
import { Link, useNavigate } from 'react-router-dom';
import PageHero from '../components/PageHero';
import { getArticles } from '../services/postService';
import './BrowsePage.css';

const formatDate = (timestamp) => {
  if (!timestamp) return 'Unknown date';
  if (timestamp.seconds) {
    return new Date(timestamp.seconds * 1000).toLocaleDateString();
  }
  const parsed = new Date(timestamp);
  return Number.isNaN(parsed.getTime()) ? 'Unknown date' : parsed.toLocaleDateString();
};

const ArticlesPage = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    const loadArticles = async () => {
      try {
        setLoading(true);
        const allArticles = await getArticles(100);
        if (isMounted) {
          setArticles(allArticles || []);
        }
      } catch (err) {
        console.error('ArticlesPage: failed to load articles', err);
        if (isMounted) {
          setError('We were unable to load the articles. Please try again later.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadArticles();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredArticles = useMemo(() => {
    if (!search) return articles;
    const needle = search.toLowerCase();
    return articles.filter((article) => {
      const haystack = [
        article.title,
        article.abstract,
        article.content,
        ...(article.tags || []),
      ]
        .filter(Boolean)
        .join(' ') // safe for toLowerCase
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [articles, search]);

  return (
    <div className="browse-page">
      <PageHero
        title="All Articles"
        subtitle="Explore every premium and community contributed article in one place."
        icon={<FiBookOpen />}
        accent="indigo"
      />

      <main className="browse-page__body">
        <section className="browse-toolbar">
          <div className="browse-toolbar__search">
            <FiSearch />
            <input
              type="search"
              placeholder="Search articles..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <button
            className="browse-toolbar__cta"
            onClick={() => navigate('/create-post?type=article')}
          >
            Publish new article
          </button>
        </section>

        {loading && <div className="browse-empty-state">Loading articles...</div>}
        {error && <div className="browse-empty-state">{error}</div>}

        {!loading && !error && filteredArticles.length === 0 && (
          <div className="browse-empty-state">
            <h2>No articles yet</h2>
            <p>Be the first to publish a thoughtful article for the community.</p>
          </div>
        )}

        {!loading && !error && filteredArticles.length > 0 && (
          <section className="browse-cards grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredArticles.map((article) => {
              const imageSrc = article.image || article.imageData || article.imageUrl;

              return (
                <article key={article.id} className="post-card post-card--article">
                  <header className="post-card__header">
                    <span className="post-card__badge post-card--article">
                      <FiBookOpen />
                      Article
                    </span>
                    <span className="post-card__date">
                      <FiClock />
                      {formatDate(article.createdAt)}
                    </span>
                  </header>
                  <h3 className="post-card__title">{article.title}</h3>
                  {imageSrc && (
                    <div className="post-card__image">
                      <img src={imageSrc} alt={article.title || 'Article image'} loading="lazy" />
                    </div>
                  )}
                  {article.abstract && (
                    <p className="post-card__excerpt">{article.abstract}</p>
                  )}

                  {article.tags?.length > 0 && (
                    <div className="post-card__footer-tags">
                      {article.tags.slice(0, 5).map((tag) => (
                        <span key={tag} className="tag-chip">
                          <FiTag />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <footer className="post-card__footer">
                    <Link to={`/article/${article.id}`} className="post-card__cta">
                      Read article →
                    </Link>
                  </footer>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
};

export default ArticlesPage;
