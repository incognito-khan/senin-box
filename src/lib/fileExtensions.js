export const VIDEO_EXTENSIONS = ["mp4", "mkv", "avi", "mov", "webm", "flv"];
export const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif", "svg"];

export const isVideoFile = (fileName = "") => {
  return VIDEO_EXTENSIONS.some((ext) =>
    fileName.toLowerCase().endsWith(`.${ext}`),
  );
};

export const isImageFile = (fileName = "") => {
  return IMAGE_EXTENSIONS.some((ext) =>
    fileName.toLowerCase().endsWith(`.${ext}`),
  );
};
