/**
 * Basic sanitiser to strip HTML tags and scripts from chat messages.
 * Prevents rudimentary XSS injections while we rely on plain text.
 */
const sanitizeMessage = (input) => {
  if (!input) return '';
  let text = String(input);
  text = text.replace(/<script.*?>[\s\S]*?<\/script>/gi, '');
  text = text.replace(/<style.*?>[\s\S]*?<\/style>/gi, '');
  text = text.replace(/<[^>]*>/g, '');
  return text.trim();
};

export default sanitizeMessage;
