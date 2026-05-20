import React, { useState } from 'react';
import { fileToBase64, validateImage, compressImage } from '../../utils/imageUtils';

const ImageUploader = ({ onImageSelected, initialImage = null, label = 'Upload Image' }) => {
  const [preview, setPreview] = useState(initialImage || '');
  const [error, setError] = useState('');

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate the image
    const validation = validateImage(file);
    if (!validation.isValid) {
      setError(validation.error);
      return;
    }

    try {
      setError('');
      
      // Convert to base64
      const base64Image = await fileToBase64(file);
      
      // Compress the image
      const compressedImage = await compressImage(base64Image);
      
      // Set preview and pass the base64 string to parent
      setPreview(compressedImage);
      onImageSelected(compressedImage);
    } catch (err) {
      console.error('Error processing image:', err);
      setError('Failed to process image. Please try again.');
    }
  }; 

  return (
    <div className="image-uploader">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>
      
      <div className="mt-1 flex items-center">
        <span className="inline-block h-24 w-24 rounded-md overflow-hidden bg-gray-100">
          {preview ? (
            <img
              src={preview}
              alt="Preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full bg-gray-200 flex items-center justify-center">
              <span className="text-gray-500">No image</span>
            </div>
          )}
        </span>
        
        <label
          htmlFor="image-upload"
          className="ml-5 bg-white py-2 px-3 border border-gray-300 rounded-md shadow-sm text-sm leading-4 font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 cursor-pointer"
        >
          {preview ? 'Change' : 'Select'}
        </label>
        
        <input
          id="image-upload"
          name="image-upload"
          type="file"
          className="sr-only"
          accept="image/*"
          onChange={handleImageChange}
        />
        
        {preview && (
          <button
            type="button"
            onClick={() => {
              setPreview('');
              onImageSelected('');
            }}
            className="ml-3 bg-white py-2 px-3 border border-gray-300 rounded-md shadow-sm text-sm leading-4 font-medium text-red-600 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            Remove
          </button>
        )}
      </div>
      
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      
      <p className="mt-2 text-xs text-gray-500">
        JPG, PNG, GIF up to 5MB
      </p>
    </div>
  );
};

export default ImageUploader;
