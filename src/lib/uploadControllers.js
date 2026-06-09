// This Map lives in JS memory (NOT Redux)
const uploadControllers = new Map();

/**
 * Save AbortController for an upload
 */
export const setUploadController = (id, controller) => {
  uploadControllers.set(id, controller);
};

/**
 * Get AbortController for canceling
 */
export const getUploadController = (id) => {
  return uploadControllers.get(id);
};

/**
 * Remove controller after finish / cancel
 */
export const removeUploadController = (id) => {
  uploadControllers.delete(id);
};
