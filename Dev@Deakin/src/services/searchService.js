import { getArticles, getQuestions } from './postService';
import { featuredArticles, featuredTutorials } from '../data/content';

const normalise = (value = '') => value.toString().toLowerCase();

const ensureArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((token) => token.trim())
      .filter(Boolean);
  }
  return [];
};

const toDateOnlyString = (input) => {
  if (!input) {
    return null;
  }

  const candidateDate = input?.seconds ? new Date(input.seconds * 1000) : new Date(input);

  if (Number.isNaN(candidateDate.getTime())) {
    return null;
  }

  const year = candidateDate.getFullYear();
  const month = String(candidateDate.getMonth() + 1).padStart(2, '0');
  const day = String(candidateDate.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const hydrateArticle = (article, source) => ({
  id: article.id || `${source}-article-${normalise(article.title)}`,
  type: 'article',
  title: article.title || 'Untitled article',
  summary: article.abstract || article.description || article.content || '',
  tags: ensureArray(article.tags),
  image: article.imageData || article.image || article.imageUrl || '',
  author: article.author || article.userEmail || 'Unknown author',
  date: article.date || article.createdAt || null,
  rating: article.rating || null,
  source,
});

const hydrateTutorial = (tutorial, source) => ({
  id: tutorial.id || `${source}-tutorial-${normalise(tutorial.title)}`,
  type: 'tutorial',
  title: tutorial.title || 'Untitled tutorial',
  summary: tutorial.description || '',
  tags: ensureArray(tutorial.tags),
  image: tutorial.image || tutorial.imageUrl || '',
  duration: tutorial.duration || '',
  level: tutorial.level || '',
  students: tutorial.students || 0,
  source,
});

const hydrateQuestion = (question, source) => ({
  id: question.id || `${source}-question-${normalise(question.title)}`,
  type: 'question',
  title: question.title || 'Untitled question',
  summary: question.body || question.content || '',
  tags: ensureArray(question.tags),
  votes: typeof question.votes === 'number' ? question.votes : 0,
  answers: Array.isArray(question.answers) ? question.answers.length : question.answers ?? 0,
  createdAt: question.createdAt || null,
  userId: question.userId || null,
  userEmail: question.userEmail || null,
  source,
});

const matchesQuery = (item, query) => {
  const haystacks = [item.title, item.summary, ...(item.tags || [])]
    .filter(Boolean)
    .map(normalise);

  return haystacks.some((haystack) => haystack.includes(query));
};

const matchesQuestionQuery = (question, query) => {
  const haystacks = [question.title, ...(question.tags || [])]
    .filter(Boolean)
    .map(normalise);

  return haystacks.some((haystack) => haystack.includes(query));
};

const dedupeById = (items) => {
  const map = new Map();
  items.forEach((item) => {
    const key = item.id || `${item.type}-${normalise(item.title)}`;
    if (!map.has(key)) {
      map.set(key, item);
    }
  });
  return Array.from(map.values());
};

export const searchContent = async (rawQuery, options = {}) => {
  const query = normalise(rawQuery).trim();
  if (!query) {
    return { articles: [], tutorials: [] };
  }

  const { articleLimit = 25 } = options;

  const [dynamicArticles] = await Promise.all([
    getArticles(articleLimit).catch((error) => {
      console.error('searchContent:getArticles failure', error);
      return [];
    }),
  ]);

  const articleCandidates = dedupeById([
    ...dynamicArticles.map((article) => hydrateArticle(article, 'firestore')),
    ...featuredArticles.map((article) => hydrateArticle(article, 'static')),
  ]);

  const tutorialCandidates = dedupeById(
    featuredTutorials.map((tutorial) => hydrateTutorial(tutorial, 'static'))
  );

  const articles = articleCandidates.filter((candidate) => matchesQuery(candidate, query));
  const tutorials = tutorialCandidates.filter((candidate) => matchesQuery(candidate, query));

  return { articles, tutorials };
};

export default searchContent;

export const searchQuestions = async (rawQuery, options = {}) => {
  const query = normalise(rawQuery).trim();
  const { limit = 25, date } = options;
  const dateFilter = typeof date === 'string' ? date.trim() : '';

  const questions = await getQuestions(limit).catch((error) => {
    console.error('searchQuestions:getQuestions failure', error);
    return [];
  });

  const candidates = dedupeById(
    questions.map((question) => hydrateQuestion(question, 'firestore'))
  );

  const filteredByDate = dateFilter
    ? candidates.filter((candidate) => {
        const candidateDate = toDateOnlyString(candidate.createdAt);
        return candidateDate === dateFilter;
      })
    : candidates;

  if (!query) {
    return filteredByDate;
  }

  return filteredByDate.filter((candidate) => matchesQuestionQuery(candidate, query));
};
