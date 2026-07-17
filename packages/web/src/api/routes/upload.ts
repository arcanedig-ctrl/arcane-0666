import { z } from "zod";
import { authed } from "../middleware/auth";
import { presignPut } from "../lib/s3";

export const upload = {
  presign: authed
    .input(z.object({ filename: z.string(), contentType: z.string() }))
    .handler(({ input }) => presignPut(input.filename, input.contentType)),
};
