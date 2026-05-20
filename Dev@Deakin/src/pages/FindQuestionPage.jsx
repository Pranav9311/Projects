import React, { useEffect, useMemo, useState } from 'react';
import {
  FiHelpCircle,
  FiTag,
  FiFileText,
  FiSearch,
  FiMessageCircle,
  FiChevronDown,
} from 'react-icons/fi';
import PageHero from '../components/PageHero';
import { searchQuestions } from '../services/searchService';
import { deleteDocument } from '../services/postService';
import { useAuth } from '../contexts/AuthContext';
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

const FindQuestionPage = () => {
  const [query, setQuery] = useState('');
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [deletingQuestionId, setDeletingQuestionId] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [expandedQuestionId, setExpandedQuestionId] = useState('');
  const { currentUser } = useAuth();

  const loadQuestions = async (term = '', options = {}) => {
    setLoading(true);
    setError('');
    try {
      const results = await searchQuestions(term, { limit: 50, ...options });
      setQuestions(results);
    } catch (err) {
      console.error('Unable to search questions', err);
      setError('Something went wrong while searching. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions('');
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed && !selectedDate) {
      setError('Enter a search term or pick a date.');
      return;
    }

    setHasSearched(true);
    await loadQuestions(trimmed, { date: selectedDate || undefined });
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleSubmit(event);
    }
  };

  const toggleExpanded = (questionId) => {
    setExpandedQuestionId((current) => (current === questionId ? '' : questionId));
  };

  const handleCardKeyDown = (event, questionId) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleExpanded(questionId);
    }
  };

  const isCurrentUserOwner = (question) => {
    if (!currentUser) {
      return false;
    }

    const ownsById = currentUser.uid && question.userId && currentUser.uid === question.userId;
    const ownsByEmail =
      currentUser.email &&
      question.userEmail &&
      currentUser.email.toLowerCase() === question.userEmail.toLowerCase();

    return ownsById || ownsByEmail;
  };

  const handleDeleteQuestion = async (question) => {
    if (!isCurrentUserOwner(question)) {
      setError('You can only delete questions you created.');
      return;
    }

    const confirmDelete = window.confirm('Are you sure you want to delete this question? This action cannot be undone.');
    if (!confirmDelete) {
      return;
    }

    setDeletingQuestionId(question.id);
    try {
      const response = await deleteDocument('questions', question.id);
      if (!response.success) {
        throw new Error(response.error || 'Failed to delete the question.');
      }
      await loadQuestions(hasSearched ? query.trim() : '', {
        date: selectedDate || undefined,
      });
    } catch (err) {
      console.error('Failed to delete question', err);
      setError(err.message || 'Unable to delete the question. Please try again.');
    } finally {
      setDeletingQuestionId('');
    }
  };

  const resultsLabel = useMemo(() => {
    if (loading) {
      return 'Searching questions...';
    }
    if (error) {
      return 'Unable to load questions';
    }
    if (hasSearched) {
      return questions.length === 0 ? 'No questions matched your search' : `${questions.length} questions found`;
    }
    return `${questions.length} latest questions`;
  }, [loading, error, hasSearched, questions.length]);

  return (
    <div className="browse-page">
      <PageHero
        title="Find Questions"
        subtitle="Search community questions by title or tags to find discussions you can learn from or contribute to."
        icon={<FiHelpCircle />}
        accent="blue"
      />

      <section className="browse-page__body" aria-label="Question search">
        <form onSubmit={handleSubmit} className="question-search" role="search">
          <div className="question-search__fields">
            <div className="question-search__field">
              <FiSearch className="question-search__icon" aria-hidden />
              <input
                type="search"
                placeholder="Search questions by title or tags..."
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  if (error) {
                    setError('');
                  }
                }}
                onKeyDown={handleKeyDown}
                aria-label="Search questions"
              />
            </div>
            <div className="question-search__field question-search__field--date">
              <label htmlFor="question-search-date" className="visually-hidden">
                Filter by creation date
              </label>
              <input
                id="question-search-date"
                type="date"
                value={selectedDate}
                onChange={(event) => {
                  setSelectedDate(event.target.value);
                  if (error) {
                    setError('');
                  }
                }}
                max={new Date().toISOString().slice(0, 10)}
              />
            </div>
          </div>
          <button type="submit" className="question-search__button">
            Search
          </button>
        </form>
        {error && (
          <p className="question-search__error" role="alert">
            {error}
          </p>
        )}

        <div className="question-results__header">
          <p className="question-results__summary">{resultsLabel}</p>
        </div>

        {loading && <div className="browse-empty-state">Loading questions...</div>}

        {!loading && !error && questions.length === 0 && (
          <div className="browse-empty-state">
            No questions to display yet. Be the first to ask something!
          </div>
        )}

        {!loading && !error && questions.length > 0 && (
          <div className="browse-page__grid">
            {questions.map((question) => {
              const isOwner = isCurrentUserOwner(question);
              const hasTags = Boolean(question.tags?.length);
              const isExpanded = expandedQuestionId === question.id;

              return (
                <article
                  key={question.id}
                  className={`post-card post-card--question${isExpanded ? ' post-card--expanded' : ''}`}
                  onClick={() => toggleExpanded(question.id)}
                  onKeyDown={(event) => handleCardKeyDown(event, question.id)}
                  tabIndex={0}
                  role="button"
                  aria-expanded={isExpanded}
                  aria-label={`View details for question ${question.title}`}
                >
                  <div className="post-card__header">
                    <span className="post-card__badge">
                      <FiFileText /> Question
                    </span>
                    <div className="post-card__header-actions">
                      <span className="post-card__date">
                        <FiHelpCircle />
                        {formatDate(question.createdAt)}
                      </span>
                      <FiChevronDown className="post-card__chevron" aria-hidden />
                    </div>
                  </div>

                  <h3 className="post-card__title">{question.title}</h3>

                  <div className="post-card__meta">
                    <span className="post-card__meta-item">
                      <FiMessageCircle /> {question.answers} answers
                    </span>
                    <span className="post-card__meta-item">
                      👍 {question.votes} votes
                    </span>
                  </div>

                  {isExpanded && (
                    <div className="post-card__details">
                      {question.summary && (
                        <p className="post-card__subtitle">{question.summary}</p>
                      )}
                      {(hasTags || isOwner) && (
                        <footer className="post-card__footer">
                          {hasTags && (
                            <div className="post-card__footer-tags">
                              {question.tags.map((tag) => (
                                <span key={tag} className="tag-chip">
                                  <FiTag /> {tag}
                                </span>
                              ))}
                            </div>
                          )}
                          {isOwner && (
                            <button
                              type="button"
                              className="post-card__delete"
                              onClick={(event) => {
                                event.stopPropagation();
                                handleDeleteQuestion(question);
                              }}
                              disabled={deletingQuestionId === question.id}
                            >
                              {deletingQuestionId === question.id ? 'Deleting…' : 'Delete question'}
                            </button>
                          )}
                        </footer>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default FindQuestionPage;
