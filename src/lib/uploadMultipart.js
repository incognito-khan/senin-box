// Standalone multipart upload utility - no AWS SDK dependency

async function _uploadPartDirect(url, blob, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.timeout = 600000;
    xhr.open("PUT", url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        onProgress((e.loaded / e.total) * 100);
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const eTag = xhr.getResponseHeader("ETag");
        resolve(eTag);
      } else {
        reject(new Error(`Part upload failed: ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during part upload"));
    xhr.ontimeout = () => reject(new Error("Upload timeout - chunk took too long"));
    xhr.send(blob);
  });
}

export async function uploadMultipart(file, options = {}) {
  const {
    initiateFn,
    getPartUrlFn,
    completeFn,
    abortFn,
    onProgress = () => {},
    abortSignal,
    chunkSize = file.size > 2 * 1024 * 1024 * 1024
      ? 100 * 1024 * 1024
      : 20 * 1024 * 1024,
    maxRetries = 3,
  } = options;

  const totalParts = Math.ceil(file.size / chunkSize);
  const parts = [];
  let uploadedBytes = 0;

  try {
    const initiateResult = await initiateFn(
      file.name,
      file.type || "application/octet-stream",
    );
    if (!initiateResult.success)
      throw new Error(initiateResult.message || "Failed to initiate multipart upload");

    const { upload_id, file_key } = initiateResult;

    if (abortSignal) {
      abortSignal.addEventListener("abort", async () => {
        if (abortFn) await abortFn(file_key, upload_id);
      });
    }

    for (let i = 0; i < totalParts; i++) {
      if (abortSignal?.aborted) throw new Error("Upload aborted");

      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, file.size);
      const partBlob = file.slice(start, end);
      const partNumber = i + 1;

      let retries = 0;
      let success = false;
      let eTag = null;

      while (!success && retries <= maxRetries) {
        try {
          const urlResult = await getPartUrlFn(file_key, upload_id, partNumber);
          if (!urlResult.success)
            throw new Error(urlResult.message || `Failed to get URL for part ${partNumber}`);

          eTag = await _uploadPartDirect(
            urlResult.upload_url,
            partBlob,
            (progress) => {
              const currentPartUploaded = (progress / 100) * (end - start);
              const totalProgress = ((uploadedBytes + currentPartUploaded) / file.size) * 100;
              onProgress(Math.round(totalProgress));
            },
          );
          success = true;
        } catch (error) {
          retries++;
          if (retries > maxRetries) {
            throw new Error(`Failed to upload part ${partNumber} after ${maxRetries} retries: ${error.message}`);
          }
          await new Promise((resolve) => setTimeout(resolve, Math.pow(2, retries - 1) * 1000));
          console.warn(`Retrying part ${partNumber} (attempt ${retries}/${maxRetries})`);
        }
      }

      parts.push({ ETag: eTag, PartNumber: partNumber });
      uploadedBytes += end - start;
    }

    const completeResult = await completeFn(
      file.name,
      file_key,
      upload_id,
      parts,
      file.size,
      file.type,
    );
    return completeResult;
  } catch (error) {
    console.error("Multipart upload failed:", error);
    throw error;
  }
}
