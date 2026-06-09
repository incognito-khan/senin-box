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

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const fileKey = searchParams.get("fileKey");
  const bucket = searchParams.get("bucket") || CONTABO_BUCKET;

  if (!fileKey) {
    return NextResponse.json({ error: "fileKey is required" }, { status: 400 });
  }

  try {
    const command = new GetObjectCommand({ Bucket: bucket, Key: fileKey });
    const signedUrl = await getSignedUrl(client, command, { expiresIn: 3600 });
    return NextResponse.json({ signedUrl });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
