import { z } from 'zod';

export const formats = z.enum(['jpeg', 'png', 'webp']);
const dimension = z.number().int().min(1).max(8192);
const bytes = z.number().int().min(100).max(20 * 1024 * 1024);
const quality = z.number().min(0.05).max(1).default(0.92);
const fit = z.enum(['contain', 'cover', 'stretch']).default('contain');
const crop = z.object({ x: z.number().int().min(0).max(8191), y: z.number().int().min(0).max(8191), width: dimension, height: dimension }).strict();
const format = formats.default('jpeg');
const notSensitive = 'Only ordinary non-sensitive raster images. Never use government ID documents, payment cards, medical records, passwords, authentication codes, or other restricted data. This opens a local processing widget; no file is uploaded to ToolVines.';

export const definitions = {
  compress_image: { title: 'Compress image', description: 'Create a new image that does not exceed the specified byte cap, preserving dimensions (source up to 16 megapixels; use resize_image first for larger photos). ' + notSensitive, schema: z.object({ maxBytes: bytes, format, quality }).strict() },
  resize_image: { title: 'Resize image', description: 'Resize an ordinary image to exact pixel dimensions with an explicit fit. ' + notSensitive, schema: z.object({ width: dimension, height: dimension, fit, format, quality }).strict() },
  crop_image: { title: 'Crop image', description: 'Crop an ordinary image by an explicit rectangle in its oriented pixel coordinates, or open the editor to choose one. ' + notSensitive, schema: z.object({ crop: crop.optional(), format, quality }).strict() },
  convert_image: { title: 'Convert image format', description: 'Convert JPEG, PNG, or WebP up to 16 megapixels to the selected format. ' + notSensitive, schema: z.object({ format: formats, quality }).strict() },
  prepare_photo: { title: 'Prepare ordinary photo', description: 'Prepare a non-sensitive ordinary photo with exact dimensions and optional maximum bytes. Not identity-document creation or verification. ' + notSensitive, schema: z.object({ width: dimension, height: dimension, maxBytes: bytes.optional(), fit, format, quality }).strict() },
};
export const recipeSchema = z.object({
  operation: z.enum(['compress_image','resize_image','crop_image','convert_image','prepare_photo']),
  format: formats, quality: z.number().min(0.05).max(1), width: dimension.optional(), height: dimension.optional(), crop: crop.optional(), fit: z.enum(['contain','cover','stretch']).optional(), maxBytes: bytes.optional(),
}).strict().superRefine((value, context) => {
  if (value.width && value.height && value.width * value.height > 16_000_000) context.addIssue({code: z.ZodIssueCode.custom, message: 'Output exceeds 16 megapixels.'});
  if (value.crop && (value.crop.x + value.crop.width > 8192 || value.crop.y + value.crop.height > 8192)) context.addIssue({code: z.ZodIssueCode.custom, message:'Crop exceeds supported bounds.'});
});
export function createRecipe(operation, args) {
  if (!Object.hasOwn(definitions, operation)) throw new Error('Unknown operation.');
  return recipeSchema.parse({ operation, ...definitions[operation].schema.parse(args) });
}
