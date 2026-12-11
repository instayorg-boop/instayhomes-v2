import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
  S3Client,
} from "npm:@aws-sdk/client-s3@3.1186.0";

type R2Settings = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
};

function settings(): R2Settings {
  const required = (name: string) => {
    const value = Deno.env.get(name)?.trim();
    if (!value) throw new Error(`${name} is not configured for the admin-deletion function.`);
    return value;
  };
  const publicUrl = required("R2_PUBLIC_URL").replace(/\/+$/, "");
  const parsedUrl = new URL(publicUrl);
  if (parsedUrl.protocol !== "https:" || parsedUrl.pathname !== "/") {
    throw new Error("R2_PUBLIC_URL must be an HTTPS origin without a path.");
  }
  return {
    accountId: required("R2_ACCOUNT_ID"),
    accessKeyId: required("R2_ACCESS_KEY_ID"),
    secretAccessKey: required("R2_SECRET_ACCESS_KEY"),
    bucket: required("R2_BUCKET_NAME"),
    publicUrl,
  };
}

function client(config: R2Settings) {
  return new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

export async function deleteR2ListingPrefix(listingId: string): Promise<void> {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(listingId)) {
    throw new Error("Invalid listing id for R2 cleanup.");
  }
  const config = settings();
  const s3 = client(config);
  let continuationToken: string | undefined;

  do {
    const page = await s3.send(
      new ListObjectsV2Command({
        Bucket: config.bucket,
        Prefix: `listings/${listingId}/`,
        ContinuationToken: continuationToken,
      }),
    );
    const objects = (page.Contents ?? [])
      .filter((object): object is typeof object & { Key: string } => !!object.Key)
      .map(({ Key }) => ({ Key }));
    if (objects.length) {
      const deleted = await s3.send(
        new DeleteObjectsCommand({
          Bucket: config.bucket,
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
    if (page.IsTruncated && !continuationToken) {
      throw new Error("R2 returned a truncated object list without a continuation token.");
    }
  } while (continuationToken);
}

export async function deleteR2PublicObject(
  url: string,
  requiredPrefix: "landlords/",
): Promise<void> {
  const config = settings();
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return;
  }
  if (parsed.origin !== config.publicUrl || parsed.search || parsed.hash) return;

  let key: string;
  try {
    key = parsed.pathname.split("/").filter(Boolean).map(decodeURIComponent).join("/");
  } catch {
    return;
  }
  if (
    !key.startsWith(requiredPrefix) ||
    key.split("/").some((part) => part === "." || part === "..")
  ) {
    return;
  }
  await client(config).send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
}
