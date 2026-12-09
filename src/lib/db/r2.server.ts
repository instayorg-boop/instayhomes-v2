// SERVER ONLY. R2 credentials must never be imported into browser code.
import {
  DeleteObjectsCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

type R2Settings = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
};

function r2Settings(): R2Settings {
  const required = (name: string) => {
    const value = process.env[name]?.trim();
    if (!value) throw new Error(`Missing server environment variable: ${name}`);
    return value;
  };
  const publicUrl = required("R2_PUBLIC_URL").replace(/\/+$/, "");
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(publicUrl);
  } catch {
    throw new Error("R2_PUBLIC_URL must be a valid https URL.");
  }
  if (parsedUrl.protocol !== "https:" || parsedUrl.pathname !== "/")
    throw new Error("R2_PUBLIC_URL must be an https origin without a path.");

  return {
    accountId: required("R2_ACCOUNT_ID"),
    accessKeyId: required("R2_ACCESS_KEY_ID"),
    secretAccessKey: required("R2_SECRET_ACCESS_KEY"),
    bucket: required("R2_BUCKET_NAME"),
    publicUrl,
  };
}

let client: S3Client | undefined;
let clientIdentity: string | undefined;

function r2Client(settings: R2Settings): S3Client {
  const identity = `${settings.accountId}:${settings.accessKeyId}`;
  if (!client || clientIdentity !== identity) {
    client?.destroy();
    client = new S3Client({
      region: "auto",
      endpoint: `https://${settings.accountId}.r2.cloudflarestorage.com`,
      forcePathStyle: true,
      credentials: {
        accessKeyId: settings.accessKeyId,
        secretAccessKey: settings.secretAccessKey,
      },
    });
    clientIdentity = identity;
  }
  return client;
}

export function publicR2Url(key: string): string {
  const { publicUrl } = r2Settings();
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  return `${publicUrl}/${encodedKey}`;
}

export async function createR2UploadUrl(
  key: string,
  contentType: string,
  contentLength: number,
): Promise<string> {
  const settings = r2Settings();
  const command = new PutObjectCommand({
    Bucket: settings.bucket,
    Key: key,
    ContentType: contentType,
    ContentLength: contentLength,
  });
  return getSignedUrl(r2Client(settings), command, {
    expiresIn: 300,
    signableHeaders: new Set(["content-type"]),
  });
}

export async function uploadR2Object(
  key: string,
  contentType: string,
  body: Uint8Array,
): Promise<string> {
  const settings = r2Settings();
  await r2Client(settings).send(
    new PutObjectCommand({
      Bucket: settings.bucket,
      Key: key,
      ContentType: contentType,
      ContentLength: body.byteLength,
      Body: body,
    }),
  );
  return publicR2Url(key);
}

export async function deleteR2Prefix(prefix: string): Promise<void> {
  const settings = r2Settings();
  const s3 = r2Client(settings);
  let continuationToken: string | undefined;

  do {
    const page = await s3.send(
      new ListObjectsV2Command({
        Bucket: settings.bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      }),
    );
    const objects = (page.Contents ?? [])
      .filter((object): object is typeof object & { Key: string } => !!object.Key)
      .map(({ Key }) => ({ Key }));

    if (objects.length) {
      const deleted = await s3.send(
        new DeleteObjectsCommand({
          Bucket: settings.bucket,
          Delete: { Objects: objects, Quiet: true },
        }),
      );
      if (deleted.Errors?.length) {
        throw new Error(
          `Could not remove R2 image objects: ${deleted.Errors[0]?.Message ?? "unknown error"}`,
        );
      }
    }

    continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
    if (page.IsTruncated && !continuationToken)
      throw new Error("R2 returned a truncated object list without a continuation token.");
  } while (continuationToken);
}
