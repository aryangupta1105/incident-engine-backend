const { z } = require('zod');

const createAPIKeySchema = z.object({
  name: z.string().min(1).max(100).trim(),
});

const revokeAPIKeySchema = z.object({
  apiKeyId: z.string().min(1),
});

module.exports = {
  createAPIKeySchema,
  revokeAPIKeySchema,
};
