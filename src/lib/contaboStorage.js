import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const CONTABO_BUCKET = process.env.NEXT_PUBLIC_CONTABO_BUCKET || "seninbox";
const BACKBLAZE_BUCKET =
  process.env.NEXT_PUBLIC_BACKBLAZE_BUCKET ||
  process.env.NEXT_PUBLIC_B2_BUCKET ||
  "";

const normalizeEndpoint = (endpoint, bucket) => {
  if (!endpoint) return "";
  const safeEndpoint = endpoint.replace(/\/$/, "");
  return bucket ? safeEndpoint.replace(`/${bucket}`, "") : safeEndpoint;
};

const contaboEndpoint = normalizeEndpoint(
  process.env.NEXT_PUBLIC_CONTABO_ENDPOINT,
  CONTABO_BUCKET,
);

const backblazeEndpoint = normalizeEndpoint(
  process.env.NEXT_PUBLIC_BACKBLAZE_ENDPOINT,
  BACKBLAZE_BUCKET,
);

const createClient = ({ endpoint, region, accessKeyId, secretAccessKey }) => {
  if (!endpoint || !accessKeyId || !secretAccessKey) return null;
  return new S3Client({
    region,
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true,
    requestHandler: {
      requestTimeout: 30000,
      httpsAgent: undefined,
    },
  });
};

const clients = {
  contabo: createClient({
    endpoint: contaboEndpoint,
    region: "default",
    accessKeyId: process.env.NEXT_PUBLIC_CONTABO_ACCESS_KEY,
    secretAccessKey: process.env.NEXT_PUBLIC_CONTABO_SECRET_KEY,
  }),
  backblaze: createClient({
    endpoint: backblazeEndpoint,
    region: process.env.NEXT_PUBLIC_BACKBLAZE_REGION || "us-east-005",
    accessKeyId:
      process.env.NEXT_PUBLIC_BACKBLAZE_ACCESS_KEY ||
      process.env.NEXT_PUBLIC_B2_ACCESS_KEY,
    secretAccessKey:
      process.env.NEXT_PUBLIC_BACKBLAZE_SECRET_KEY ||
      process.env.NEXT_PUBLIC_B2_SECRET_KEY,
  }),
};

const resolveProvider = (fileName = "") => {
  if ((fileName || "").includes("/b2/") || (fileName || "").startsWith("b2/")) {
    return "backblaze";
  }
  return "contabo";
};

const getProviderConfig = (provider) => {
  if (provider === "backblaze") {
    return {
      client: clients.backblaze, // Removed fallback to contabo
      bucket: BACKBLAZE_BUCKET,
      endpoint: backblazeEndpoint,
    };
  }

  return {
    client: clients.contabo,
    bucket: CONTABO_BUCKET,
    endpoint: contaboEndpoint,
  };
};

export const contaboStorage = {
  /**
   * Upload a file to Contabo Object Storage
   */
  async uploadFile(file, fileName, bucketName = "") {
    try {
      const provider = resolveProvider(fileName);
      const { client, bucket } = getProviderConfig(provider);
      if (!client) {
        throw new Error("Storage client is not configured");
      }

      // Convert File to Uint8Array for better compatibility
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);

      const uploadParams = {
        Bucket: bucketName || bucket,
        Key: fileName,
        Body: uint8Array,
        ContentType: file.type,
        // ACL: 'public-read', // Remove ACL - will rely on bucket policy
      };

      console.log("Uploading to:", bucketName, fileName);
      const command = new PutObjectCommand(uploadParams);
      const result = await client.send(command);

      // Generate signed URL for the uploaded file
      const signedUrl = await contaboStorage.getSignedUrl(fileName, bucketName);

      return {
        success: true,
        fileName, // Return the file key/path
        signedUrl,
        publicUrl: contaboStorage.getPublicUrl(fileName, bucketName), // Keep for reference
        result,
      };
    } catch (error) {
      console.error("Upload error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  },

  /**
   * Delete a file from Contabo Object Storage
   */
  async deleteFile(fileName, bucketName = "") {
    try {
      const provider = resolveProvider(fileName);
      const { client, bucket } = getProviderConfig(provider);
      if (!client) {
        throw new Error("Storage client is not configured");
      }
      const deleteParams = {
        Bucket: bucketName || bucket,
        Key: fileName,
      };

      const command = new DeleteObjectCommand(deleteParams);
      const result = await client.send(command);

      return {
        success: true,
        result,
      };
    } catch (error) {
      console.error("Delete error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  },

  /**
   * Get signed URL for a file (for private buckets)
   */
  async getSignedUrl(fileName, bucketName = "", expiresIn = 3600) {
    try {
      const provider = resolveProvider(fileName);
      const { client, bucket } = getProviderConfig(provider);
      if (!client) {
        throw new Error("Storage client is not configured");
      }

      const command = new GetObjectCommand({
        Bucket: bucketName || bucket,
        Key: fileName,
      });

      const signedUrl = await getSignedUrl(client, command, { expiresIn });
      return signedUrl;
    } catch (error) {
      console.error("Error generating signed URL:", error);
      return null;
    }
  },

  /**
   * Get public URL for a file (for public buckets)
   */
  getPublicUrl(fileName, bucketName = "") {
    const provider = resolveProvider(fileName);
    const { endpoint, bucket } = getProviderConfig(provider);
    return `${endpoint}/${bucketName || bucket}/${fileName}`;
  },

  /**
   * Multipart Upload Logic with Enhanced Large File Support
   */
  async uploadMultipart(file, options = {}) {
    const {
      initiateFn,
      getPartUrlFn,
      completeFn,
      abortFn,
      onProgress = () => {},
      abortSignal,
      // Adaptive chunk size: 50MB for files >2GB, 20MB for smaller files
      chunkSize = file.size > 2 * 1024 * 1024 * 1024
        ? 100 * 1024 * 1024 // 100MB for files >2GB
        : 20 * 1024 * 1024, // 20MB for smaller files
      maxRetries = 3,
    } = options;

    const totalParts = Math.ceil(file.size / chunkSize);
    const parts = [];
    let uploadedBytes = 0;

    try {
      // Step 1: Initiate
      const initiateResult = await initiateFn(
        file.name,
        file.type || "application/octet-stream",
      );
      if (!initiateResult.success)
        throw new Error(
          initiateResult.message || "Failed to initiate multipart upload",
        );

      const { upload_id, file_key } = initiateResult;

      // Listen for abort signal
      if (abortSignal) {
        abortSignal.addEventListener("abort", async () => {
          if (abortFn) await abortFn(file_key, upload_id);
        });
      }

      // Step 2: Upload parts with retry logic
      for (let i = 0; i < totalParts; i++) {
        if (abortSignal?.aborted) throw new Error("Upload aborted");

        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, file.size);
        const partBlob = file.slice(start, end);
        const partNumber = i + 1;

        let retries = 0;
        let success = false;
        let eTag = null;

        // Retry logic for each part
        while (!success && retries <= maxRetries) {
          try {
            // Get presigned URL for this part
            const urlResult = await getPartUrlFn(
              file_key,
              upload_id,
              partNumber,
            );
            if (!urlResult.success)
              throw new Error(
                urlResult.message || `Failed to get URL for part ${partNumber}`,
              );

            // Upload the part with progress tracking
            eTag = await this._uploadPartDirect(
              urlResult.upload_url,
              partBlob,
              (progress) => {
                const currentPartUploaded = (progress / 100) * (end - start);
                const totalProgress =
                  ((uploadedBytes + currentPartUploaded) / file.size) * 100;
                onProgress(Math.round(totalProgress));
              },
            );

            success = true;
          } catch (error) {
            retries++;
            if (retries > maxRetries) {
              throw new Error(
                `Failed to upload part ${partNumber} after ${maxRetries} retries: ${error.message}`,
              );
            }
            // Exponential backoff: wait 1s, 2s, 4s between retries
            await new Promise((resolve) =>
              setTimeout(resolve, Math.pow(2, retries - 1) * 1000),
            );
            console.warn(
              `Retrying part ${partNumber} (attempt ${retries}/${maxRetries})`,
            );
          }
        }

        parts.push({ ETag: eTag, PartNumber: partNumber });
        uploadedBytes += end - start;
      }

      // Step 3: Complete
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
  },

  async _uploadPartDirect(url, blob, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      // Set longer timeout for large chunks
      xhr.timeout = 600000; // 10 minutes timeout for large parts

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
      xhr.ontimeout = () =>
        reject(new Error("Upload timeout - chunk took too long"));
      xhr.send(blob);
    });
  },
};

export default contaboStorage;


