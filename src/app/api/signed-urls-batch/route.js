import { NextResponse } from "next/server";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const CONTABO_BUCKET = process.env.CONTABO_BUCKET || process.env.NEXT_PUBLIC_CONTABO_BUCKET || "seninbox";
const normalizeEndpoint = (endpoint, bucket) => {
  if (!endpoint) return "";
  const safeEndpoint = endpoint.replace(/\/$/, "");
  return bucket ? safeEndpoint.replace(`/${bucket}`, "") : safeEndpoint;
};
const contaboEndpoint = normalizeEndpoint(
  process.env.CONTABO_ENDPOINT || process.env.NEXT_PUBLIC_CONTABO_ENDPOINT,
  CONTABO_BUCKET,
);
const client = new S3Client({
  region: "default",
  endpoint: contaboEndpoint,
  credentials: {
    accessKeyId: process.env.CONTABO_ACCESS_KEY || process.env.NEXT_PUBLIC_CONTABO_ACCESS_KEY,
    secretAccessKey: process.env.CONTABO_SECRET_KEY || process.env.NEXT_PUBLIC_CONTABO_SECRET_KEY,
  },
  forcePathStyle: true,
});

export async function POST(request) {
  try {
    const { fileKeys, bucket } = await request.json();
    if (!fileKeys || !Array.isArray(fileKeys) || fileKeys.length === 0) {
      return NextResponse.json({ error: "fileKeys array is required" }, { status: 400 });
    }
    const targetBucket = bucket || CONTABO_BUCKET;
    const results = await Promise.all(
      fileKeys.map(async (fileKey) => {
        try {
          const command = new GetObjectCommand({ Bucket: targetBucket, Key: fileKey });
          const signedUrl = await getSignedUrl(client, command, { expiresIn: 3600 });
          return { fileKey, signedUrl };
        } catch (error) {
          return { fileKey, error: error.message };
        }
      })
    );
    const urlMap = {};
    results.forEach(({ fileKey, signedUrl }) => {
      if (signedUrl) urlMap[fileKey] = signedUrl;
    });
    return NextResponse.json({ urls: urlMap });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
