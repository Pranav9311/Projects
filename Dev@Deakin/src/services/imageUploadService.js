const toBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });

export const uploadArticleImage = async (file) => {
  if (!file) {
    throw new Error('No file selected for upload.');
  }

  const base64 = await toBase64(file);
  return {
    dataUrl: base64,
  };
};
