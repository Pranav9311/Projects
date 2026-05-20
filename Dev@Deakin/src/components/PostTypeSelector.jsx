import React from 'react';
 
const PostTypeSelector = ({ postType, onPostTypeChange }) => {
  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-white/20">
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
          </svg>
        </div>
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
            Choose Your Post Type
          </h2>
          <p className="mt-1 text-gray-600">Select the type of content you want to create</p>
        </div>
      </div>
      
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
        <label className={`relative flex cursor-pointer rounded-xl border-2 p-4 ${
          postType === 'question' 
            ? 'border-blue-500 bg-blue-50/50' 
            : 'border-gray-200 bg-white/50 hover:bg-gray-50'
        }`}>
          <input 
            type="radio" 
            name="postType" 
            value="question" 
            checked={postType === 'question'}
            onChange={onPostTypeChange}
            className="sr-only"
          />
          <div className="flex gap-4">
            <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
              postType === 'question' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500'
            }`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
              </svg>
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Question</h3>
              <p className="text-sm text-gray-500">Ask the community for help</p>
            </div>
          </div>
        </label>

        <label className={`relative flex cursor-pointer rounded-xl border-2 p-4 ${
          postType === 'article' 
            ? 'border-emerald-500 bg-emerald-50/50' 
            : 'border-gray-200 bg-white/50 hover:bg-gray-50'
        }`}>
          <input 
            type="radio" 
            name="postType" 
            value="article" 
            checked={postType === 'article'}
            onChange={onPostTypeChange}
            className="sr-only"
          />
          <div className="flex gap-4">
            <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
              postType === 'article' ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-500'
            }`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
              </svg>
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Article</h3>
              <p className="text-sm text-gray-500">Share your knowledge and insights</p>
            </div>
          </div>
        </label>
      </div>
    </div>
  );
};

export default PostTypeSelector;