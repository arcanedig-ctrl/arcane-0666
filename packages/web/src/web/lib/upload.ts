import { client } from "./api";

/** Presign + PUT a file to storage, returns the object key to store on records. */
export async function uploadFile(file: File): Promise<string> {
  const { url, key } = await client.upload.presign({
    filename: file.name,
    contentType: file.type || "application/octet-stream",
  });
  const res = await fetch(url, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type || "application/octet-stream" },
  });
  if (!res.ok) throw new Error("Upload failed");
  return key;
}
