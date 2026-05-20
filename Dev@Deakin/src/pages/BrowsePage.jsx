import React, { useEffect, useMemo, useState } from 'react';
import {
  FiCompass,
  FiCalendar, 
  FiTag,
  FiFileText,
  FiBookOpen,
} from 'react-icons/fi';
import PageHero from '../components/PageHero';
import { fetchPosts } from '../services/postService';
import './BrowsePage.css';

const formatDate = (timestamp) => {
  if (!timestamp) {
    return 'Just now';
  }

  const date = timestamp.seconds
    ? new Date(timestamp.seconds * 1000)
    : new Date(timestamp);

  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const BrowsePage = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    const loadPosts = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchPosts();
        if (isMounted) {
          setPosts(data);
        }
      } catch (err) {
        console.error(err);
        if (isMounted) {
          setError('Unable to load posts. Please try again later.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadPosts();

    return () => {
      isMounted = false;
    };
  }, []);

  const articles = useMemo(
    () => posts.filter((post) => post.type === 'article'),
    [posts]
  );

  return (
    <div className="browse-page">
      <PageHero
        title="Discover Articles"
        subtitle="Browse in-depth articles from the community to stay inspired and informed."
        icon={<FiCompass />}
        accent="magenta"
      />

      <main className="browse-page__body">
        {loading && <div className="browse-empty-state">Loading articles...</div>}
        {error && <div className="browse-empty-state">{error}</div>}

        {!loading && !error && articles.length === 0 && (
          <div className="browse-empty-state">
            No articles yet. Be the first to publish an article!
          </div>
        )}

        {!loading && !error && articles.length > 0 && (
          <section>
            <header className="card-heading" style={{ marginBottom: 20 }}>
              <div className="card-heading__icon card-heading__icon--emerald">
                <FiBookOpen />
              </div>
              <div>
                <h2 className="card-heading__title">Latest Articles</h2>
                <p className="card-heading__subtitle">
                  Explore long-form knowledge, stories, and insights shared by the community.
                </p>
              </div>
            </header>

            <div className="browse-page__grid">
              {articles.map((article) => (
                <article key={article.id} className="post-card post-card--article">
                  <div className="post-card__header">
                    <span className="post-card__badge">
                      <FiBookOpen /> Article
                    </span>
                    <span className="post-card__date">
                      <FiCalendar />
                      {formatDate(article.createdAt)}
                    </span>
                  </div>

                  <h3 className="post-card__title">{article.title}</h3>
                  {article.abstract && <p className="post-card__subtitle">{article.abstract}</p>}

                  {(article.imageData || article.imageUrl) && (
                    <div className="post-card__image">
                      <img src={article.imageData || article.imageUrl} alt={article.title} loading="lazy" />
                    </div>
                  )}

                  <p className="post-card__subtitle">{article.content}</p>

                  {article.tags?.length > 0 && (
                    <footer className="post-card__footer">
                      <div className="post-card__footer-tags">
                        {article.tags.map((tag) => (
                          <span key={tag} className="tag-chip">
                            <FiTag /> {tag}
                          </span>
                        ))}

                      </div>
                    </footer>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default BrowsePage;
