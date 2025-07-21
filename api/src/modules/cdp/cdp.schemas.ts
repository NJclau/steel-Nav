import { z } from "zod";

export const GetDevtoolsUrlSchema = z.object({
  pageId: z.string().optional(),
});

const ValidateWcagSchema = z.object({
  url: z.string().url(),
});

export default { GetDevtoolsUrlSchema, ValidateWcagSchema };
  GetDevtoolsUrlSchema,
};
