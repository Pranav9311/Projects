import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiBarChart2,
  FiFileText,
  FiHelpCircle,
  FiTrendingUp,
  FiUsers,
  FiClock,
  FiActivity,
} from 'react-icons/fi';
import { fetchPosts } from '../services/postService';
import { useAuth } from '../contexts/AuthContext';
import PageHero from '../components/PageHero';
import './BrowsePage.css';

const buildTagSummary = (posts) => {
  const tagCounter = posts.reduce((acc, post) => {
    (post.tags || []).forEach((tag) => {
      const key = tag.toLowerCase();
      acc[key] = (acc[key] || 0) + 1;
    });
    return acc;
  }, {});

  const entries = Object.entries(tagCounter)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return entries;
};

const AnalyticsDashboard = () => {
  const navigate = useNavigate();
  const { isPremium, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    if (!authLoading && !isPremium) {
      navigate('/pricing', { replace: true, state: { from: '/analytics' } });
    }
  }, [authLoading, isPremium, navigate]);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        setLoading(true);
        const data = await fetchPosts();
        if (isMounted) {
          setPosts(data || []);
        }
      } catch (err) {
        console.error('AnalyticsDashboard: failed to load posts', err);
        if (isMounted) {
          setError('Unable to load analytics. Please try again later.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    if (isPremium) {
      loadData();
    }

    return () => {
      isMounted = false;
    };
  }, [isPremium]);

  const { articlePosts, questionPosts } = useMemo(() => {
    const articles = posts.filter((post) => post.type === 'article');
    const questions = posts.filter((post) => post.type === 'question');
    return { articlePosts: articles, questionPosts: questions };
  }, [posts]);

  const totalMembersHelped = useMemo(() => {
    return questionPosts.reduce((sum, question) => sum + (question.views || 0), 0);
  }, [questionPosts]);

  const totalVotes = useMemo(() => {
    return questionPosts.reduce((sum, question) => sum + (question.votes || 0), 0);
  }, [questionPosts]);

  const averageArticleRating = useMemo(() => {
    if (articlePosts.length === 0) return 0;
    const totalRating = articlePosts.reduce((sum, article) => sum + (article.rating || 0), 0);
    return Math.round((totalRating / articlePosts.length) * 10) / 10;
  }, [articlePosts]);

  const latestPosts = useMemo(() => {
    return [...posts]
      .sort((a, b) => {
        const aDate = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.createdAt || 0).getTime();
        const bDate = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.createdAt || 0).getTime();
        return bDate - aDate;
      })
      .slice(0, 6);
  }, [posts]);

  const popularTags = useMemo(() => buildTagSummary(posts), [posts]);

  if (!isPremium) {
    return null;
  }

  return (
    <div className="browse-page">
      <PageHero
        title="Premium Analytics"
        subtitle="Understand how your community content is performing across questions and articles."
        icon={<FiBarChart2 />}
        accent="blue"
      />

      <main className="browse-page__body">
        {loading && <div className="browse-empty-state">Loading insights...</div>}
        {error && <div className="browse-empty-state">{error}</div>}

        {!loading && !error && (
          <>
            <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              <AnalyticsSummaryCard
                icon={<FiTrendingUp />}
                label="Total Posts"
                value={posts.length}
                helper="Combined articles and questions"
              />
              <AnalyticsSummaryCard
                icon={<FiFileText />}
                label="Articles Published"
                value={articlePosts.length}
                helper={`${averageArticleRating || 0}★ avg rating`}
              />
              <AnalyticsSummaryCard
                icon={<FiHelpCircle />}
                label="Questions Asked"
                value={questionPosts.length}
                helper={`${totalVotes} total votes`}
              />
              <AnalyticsSummaryCard
                icon={<FiUsers />}
                label="Readers Reached"
                value={totalMembersHelped}
                helper="Estimated from question views"
              />
            </section>

            <section className="grid gap-5 md:grid-cols-2">
              <AnalyticsPanel title="Content Breakdown" icon={<FiActivity />}> 
                <BreakdownBar
                  label="Articles"
                  value={articlePosts.length}
                  total={posts.length}
                  accent="emerald"
                />
                <BreakdownBar
                  label="Questions"
                  value={questionPosts.length}
                  total={posts.length}
                  accent="indigo"
                />
              </AnalyticsPanel>

              <AnalyticsPanel title="Top Tags" icon={<FiTrendingUp />}>
                {popularTags.length === 0 ? (
                  <p className="text-sm text-slate-500">No tags collected yet.</p>
                ) : (
                  <ul className="space-y-3">
                    {popularTags.map((tag) => (
                      <li key={tag.name} className="flex items-center justify-between text-sm text-slate-600">
                        <span className="font-medium text-slate-700">#{tag.name}</span>
                        <span className="text-indigo-600 font-semibold">{tag.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </AnalyticsPanel>
            </section>

            <section className="grid gap-5">
              <AnalyticsPanel title="Latest Activity" icon={<FiClock />}>
                {latestPosts.length === 0 ? (
                  <p className="text-sm text-slate-500">No recent posts yet.</p>
                ) : (
                  <div className="grid gap-3">
                    {latestPosts.map((post) => (
                      <article key={post.id} className="post-card post-card--article">
                        <div className="post-card__header">
                          <span className={`post-card__badge ${post.type === 'question' ? '' : 'post-card--article'}`}>
                            {post.type === 'question' ? <FiHelpCircle /> : <FiFileText />}
                            {post.type === 'question' ? 'Question' : 'Article'}
                          </span>
                          <span className="post-card__date">
                            <FiClock />
                            {post.createdAt?.seconds
                              ? new Date(post.createdAt.seconds * 1000).toLocaleDateString()
                              : post.createdAt
                                ? new Date(post.createdAt).toLocaleDateString()
                                : 'N/A'}
                          </span>
                        </div>
                        <h3 className="post-card__title">{post.title}</h3>
                        {post.tags?.length > 0 && (
                          <div className="post-card__footer-tags">
                            {post.tags.slice(0, 4).map((tag) => (
                              <span key={tag} className="tag-chip">#{tag}</span>
                            ))}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </AnalyticsPanel>
            </section>
          </>
        )}
      </main>
    </div>
  );
};

const AnalyticsSummaryCard = ({ icon, label, value, helper }) => (
  <div className="post-card">
    <div className="flex items-center justify-between">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 text-xl">
        {icon}
      </div>
      <span className="text-3xl font-bold text-slate-900">{value}</span>
    </div>
    <p className="mt-4 text-sm font-semibold text-slate-700">{label}</p>
    {helper && <p className="text-xs text-slate-500 mt-1">{helper}</p>}
  </div>
);

const AnalyticsPanel = ({ title, icon, children }) => (
  <div className="post-card">
    <header className="flex items-center gap-3 mb-4">
      <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600">
        {icon}
      </div>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
    </header>
    <div className="space-y-4">{children}</div>
  </div>
);

const BreakdownBar = ({ label, value, total, accent = 'indigo' }) => {
  const percentage = total === 0 ? 0 : Math.round((value / total) * 100);
  const accentClass = accent === 'emerald' ? 'bg-emerald-500' : 'bg-indigo-500';
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-500 mb-1">
        <span>{label}</span>
        <span>{percentage}%</span>
      </div>
      <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
        <div className={`h-full ${accentClass} transition-all duration-300`} style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
