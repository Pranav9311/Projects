import React from 'react';
import { Link } from 'react-router-dom';
import { featuredArticles } from '../data/content';

const FeaturedArticles = ({ limit }) => {
  const articles = limit ? featuredArticles.slice(0, limit) : featuredArticles;

  return (
    <section className="py-12">
      <div className="max-w-6xl mx-auto px-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold text-gray-800">Featured Articles</h2>
          <Link
            to="/articles"
            className="border-2 border-indigo-500 text-indigo-500 px-4 py-2 rounded font-medium hover:bg-indigo-500 hover:text-white transition-colors"
          >
            See all articles
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {articles.map(article => (
            <div 
              key={article.id} 
              className="bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transform hover:-translate-y-1 transition-all duration-300 cursor-pointer"
            >
              <img 
                src={article.image} 
                alt={article.title} 
                className="w-full h-48 object-cover"
              />
              <div className="p-6">
                <h3 className="text-xl font-bold mb-2 text-gray-800">
                  {article.title}
                </h3>
                <p className="text-gray-600 leading-relaxed mb-4">
                  {article.description}
                </p>
                <div className="flex justify-between items-center text-sm text-gray-500 mb-2">
                  <span>By {article.author}</span>
                  <span>{article.date}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-yellow-400 text-lg">★</span>
                  <span className="text-gray-600 text-sm">{article.rating}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedArticles;