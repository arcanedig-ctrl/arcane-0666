import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const s3 = new S3Client({
  region: "auto",
  endpoint: process.env.S3_ENDPOINT,
  forcePathStyle: false,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID!,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
  },
});

const urlCache = new Map<string, { url: string; expires: number }>();

/** Presigned GET url for a stored object key, cached in-memory for reuse. */
export async function presignGet(key: string | null | undefined): Promise<string | null> {
  if (!key) return null;
  const cached = urlCache.get(key);
  const now = Date.now();
  if (cached && cached.expires > now + 30_000) return cached.url;
  const url = await getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }),
    { expiresIn: 3600 },
  );
  urlCache.set(key, { url, expires: now + 3600 * 1000 });
  return url;
}

export async function presignPut(filename: string, contentType: string) {
  const key = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const url = await getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn: 600 },
  );
  return { url, key };
}
