import React from 'react';
import { featuredTutorials } from '../data/content';

const FeaturedTutorials = ({ limit }) => {
  const tutorials = limit ? featuredTutorials.slice(0, limit) : featuredTutorials;

  const getLevelColor = (level) => {
    switch(level) {
      case 'Beginner': return 'bg-green-500';
      case 'Intermediate': return 'bg-yellow-500';
      case 'Advanced': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-6xl mx-auto px-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold text-gray-800">Featured Tutorials</h2>
          <button className="border-2 border-indigo-500 text-indigo-500 px-4 py-2 rounded font-medium hover:bg-indigo-500 hover:text-white transition-colors">
            See all tutorials
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {tutorials.map(tutorial => (
            <div 
              key={tutorial.id} 
              className="bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transform hover:-translate-y-1 transition-all duration-300 cursor-pointer"
            >
              <img 
                src={tutorial.image} 
                alt={tutorial.title} 
                className="w-full h-48 object-cover"
              />
              <div className="p-6">
                <h3 className="text-xl font-bold mb-2 text-gray-800">
                  {tutorial.title}
                </h3>
                <p className="text-gray-600 leading-relaxed mb-4">
                  {tutorial.description}
                </p>
                <div className="flex justify-between items-center text-sm text-gray-500 mb-2">
                  <span>⏱️ {tutorial.duration}</span>
                  <span className={`${getLevelColor(tutorial.level)} text-white px-2 py-1 rounded-full text-xs font-medium`}>
                    {tutorial.level}
                  </span>
                </div>
                <div className="text-sm text-gray-600">
                  👥 {tutorial.students} students enrolled
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedTutorials;