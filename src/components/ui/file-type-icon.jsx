import { FileIcon, defaultStyles } from "react-file-icon";

const getExtension = (filename = "") => {
  const parts = filename.split(".");
  return parts.length > 1 ? parts.pop().toLowerCase() : "";
};

const FileTypeIcon = ({ filename, size = 32 }) => {
  const ext = getExtension(filename);

  const style =
    defaultStyles[ext] ||
    defaultStyles.doc; // fallback so UI never breaks

  return (
    <div style={{ width: size, height: size }}>
      <FileIcon extension={ext} {...style} />
    </div>
  );
};

export default FileTypeIcon;
