// @ts-nocheck
const { z } = require('zod');

const phoneSchema = z
  .string()
  .regex(/^\d{10,15}$/, 'phone_must_be_numeric_10_15')
  .transform(val => (typeof val === 'string' ? val.trim() : val));

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'invalid_object_id')
  .transform(val => (typeof val === 'string' ? val.trim() : val));

const paginationSchema = z.object({
  page: z.preprocess(
    val => (val === undefined ? undefined : Number(val)),
    z.number().int().min(1).default(1)
  ),
  limit: z.preprocess(
    val => (val === undefined ? undefined : Number(val)),
    z.number().int().min(10).max(100).default(20)
  ),
});

function collapseWhitespace(value) {
  if (typeof value !== 'string') return value;
  return value.replace(/\s+/g, ' ').trim();
}

function normalizeCategoryName(value) {
  if (typeof value !== 'string') return value;
  return collapseWhitespace(value).toLowerCase();
}

function normalizeString(value) {
  if (typeof value !== 'string') return value;
  return collapseWhitespace(value);
}

module.exports = {
  phoneSchema,
  objectIdSchema,
  paginationSchema,
  normalizeCategoryName,
  normalizeString,
  collapseWhitespace,
};
