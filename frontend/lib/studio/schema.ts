import { z } from "zod";
import type { GenericnessReport } from "@/lib/voice/genericness";

export const STUDIO_LIMITS = {
  pastPostsMin: 80,
  pastPostsMax: 6000,
  shippedMin: 20,
  shippedMax: 4000,
  whyMax: 1000,
  accessCodeMax: 64,
} as const;

export const studioRequestSchema = z.object({
  pastPosts: z
    .string()
    .trim()
    .min(STUDIO_LIMITS.pastPostsMin, "Paste at least two of your posts so we can learn your voice.")
    .max(STUDIO_LIMITS.pastPostsMax, "That's a lot. Keep past posts under 6,000 characters."),
  shipped: z
    .string()
    .trim()
    .min(STUDIO_LIMITS.shippedMin, "Tell us what you shipped (a sentence or two is enough).")
    .max(STUDIO_LIMITS.shippedMax, "Keep this under 4,000 characters."),
  why: z.string().trim().max(STUDIO_LIMITS.whyMax).optional(),
  accessCode: z.string().trim().max(STUDIO_LIMITS.accessCodeMax).optional(),
});

export type StudioRequest = z.infer<typeof studioRequestSchema>;

export const POST_FORMATS = ["linkedin", "x", "x_short"] as const;
export type PostFormat = (typeof POST_FORMATS)[number];

export const generatedPostsSchema = z.object({
  posts: z
    .array(z.object({ format: z.enum(POST_FORMATS), text: z.string().trim().min(1) }))
    .min(1)
    .max(POST_FORMATS.length),
});

export interface GeneratedPost {
  format: PostFormat;
  text: string;
}

export interface StudioResponse {
  posts: GeneratedPost[];
  voice: { before: GenericnessReport; after: GenericnessReport };
  remaining: number;
}

export type StudioErrorCode = "validation" | "quota" | "upstream" | "unconfigured";

export interface StudioErrorResponse {
  error: StudioErrorCode;
  message: string;
  remaining?: number;
}
