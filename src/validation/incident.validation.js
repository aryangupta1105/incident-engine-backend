// @ts-nocheck
const { z } = require('zod');
const { phoneSchema, objectIdSchema, normalizeCategoryName, normalizeString, paginationSchema } = require('./common.validation');

const severityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

const createIncidentSchema = z
  .object({
    creatorPhone: phoneSchema.optional(),
    assigneePhones: z.array(phoneSchema).optional(),
    sourceName: z.preprocess(normalizeString, z.string().min(1).max(100)),
    categoryName: z.preprocess(normalizeCategoryName, z.string().min(1).max(100)),
    summary: z.preprocess(normalizeString, z.string().min(5).max(200)),
    description: z.preprocess(normalizeString, z.string().max(2000)).optional(),
    severity: severityEnum,
  })
  .strict();

const incidentIdParamSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

const activeIncidentsQuerySchema = paginationSchema;

module.exports = {
  createIncidentSchema,
  incidentIdParamSchema,
  activeIncidentsQuerySchema,
  severityEnum,
};
