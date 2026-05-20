import React from 'react';
 
const FormInput = ({ label, value, onChange, placeholder, required, icon }) => {
  return (
    <div className="space-y-3">
      <label className="flex items-center text-base font-semibold text-gray-700">
        {icon && (
          <span className="mr-2 flex-shrink-0 w-5 h-5 text-gray-500">
            {icon}
          </span>
        )}
        {label}
        {required && (
          <span className="ml-1 text-red-500 font-normal">*</span>
        )}
      </label>
      <div className="relative">
        <input 
          type="text" 
          className="block w-full px-4 py-3 rounded-xl border-2 border-gray-200 
                     bg-white/50 backdrop-blur-sm
                     text-gray-900 placeholder-gray-400
                     transition duration-200 ease-in-out
                     focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none
                     hover:border-gray-300"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
        />
        {icon && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-400">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};

export default FormInput;