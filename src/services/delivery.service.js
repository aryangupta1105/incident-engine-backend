const IncidentLog = require('../models/IncidentLog');
const User = require('../models/User');
const { sendPushToUser, sendPush } = require('./push.service');
const { callUser } = require('./call.service');

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 0;

function shouldRetry(error) {
  if (!error) return false;
  const errorStr = (error || '').toString().toLowerCase();
  if (errorStr.includes('timeout') || errorStr.includes('econnrefused') || errorStr.includes('enotfound')) return true;
  if (errorStr.includes('5xx') || errorStr.includes('500') || errorStr.includes('502') || errorStr.includes('503')) return true;
  if (errorStr.includes('voice_call_failed') || errorStr.includes('network')) return true;
  return false;
}

async function logDeliveryAttempt(incidentId, channel, severity, attempt, maxAttempts, status, error) {
  await IncidentLog.create({
    incidentId,
    action: 'DELIVERY_ATTEMPT',
    metadata: { channel, severity, attempt, maxAttempts, status, error: error || null },
    createdAt: new Date(),
  });
}

async function attemptPushWithRetry(userId, incident, incidentId, severity) {
  let lastError = null;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const pushResults = await sendPush({
        userId,
        title: incident.summary,
        body: incident.description || 'New incident assigned',
        payload: {
          incidentId: incident._id.toString(),
          severity: incident.severity,
        },
      });

      if (pushResults.length === 0) {
        lastError = 'no_device_tokens';
        await logDeliveryAttempt(incidentId, 'PUSH', severity, attempt, MAX_RETRIES, 'FAILED', lastError);
        return { ok: false, error: lastError };
      }

      const hasSuccess = pushResults.some(r => r.status === 'SUCCESS');
      const allSuccess = pushResults.every(r => r.status === 'SUCCESS');

      if (allSuccess) {
        await logDeliveryAttempt(incidentId, 'PUSH', severity, attempt, MAX_RETRIES, 'SUCCESS', null);
        return { ok: true };
      } else if (hasSuccess) {
        const failedCount = pushResults.filter(r => r.status === 'FAILED').length;
        lastError = `partial_success_${failedCount}_failed`;
        await logDeliveryAttempt(incidentId, 'PUSH', severity, attempt, MAX_RETRIES, 'SUCCESS', lastError);
        return { ok: true };
      } else {
        const errors = pushResults.map(r => r.error).filter(Boolean).join(', ');
        lastError = errors || 'push_failed';
        await logDeliveryAttempt(incidentId, 'PUSH', severity, attempt, MAX_RETRIES, 'FAILED', lastError);
        if (!shouldRetry(lastError) || attempt === MAX_RETRIES) break;
      }
    } catch (err) {
      lastError = err.message;
      await logDeliveryAttempt(incidentId, 'PUSH', severity, attempt, MAX_RETRIES, 'FAILED', lastError);
      if (!shouldRetry(lastError) || attempt === MAX_RETRIES) break;
    }
  }
  return { ok: false, error: lastError };
}

async function attemptCallWithRetry(phone, message, incidentId, severity) {
  let lastError = null;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const callResult = await callUser(phone, message);
      if (callResult.ok) {
        await logDeliveryAttempt(incidentId, 'CALL', severity, attempt, MAX_RETRIES, 'SUCCESS', null);
        return { ok: true };
      }
      lastError = callResult.error;
      await logDeliveryAttempt(incidentId, 'CALL', severity, attempt, MAX_RETRIES, 'FAILED', lastError);
      if (!shouldRetry(lastError) || attempt === MAX_RETRIES) break;
    } catch (err) {
      lastError = err.message;
      await logDeliveryAttempt(incidentId, 'CALL', severity, attempt, MAX_RETRIES, 'FAILED', lastError);
      if (!shouldRetry(lastError) || attempt === MAX_RETRIES) break;
    }
  }
  return { ok: false, error: lastError };
}

async function deliverIncident(incident) {
  if (!incident) {
    console.log('[DELIVERY] No incident provided');
    return;
  }
  
  const { resolverGroup = [], severity, summary, _id: incidentId } = incident;
  const targets = Array.isArray(resolverGroup) ? resolverGroup : [];

  console.log(`[DELIVERY] Starting delivery for incident ${incidentId}`);
  console.log(`[DELIVERY] Severity: ${severity}, Targets: ${targets.length}`);
  console.log(`[DELIVERY] Resolver group:`, targets);

  if (targets.length === 0) {
    console.log('[DELIVERY] ⚠️ No resolvers in resolverGroup - skipping delivery');
    return;
  }

  for (const userId of targets) {
    console.log(`[DELIVERY] Attempting push to user ${userId}`);
    await attemptPushWithRetry(userId, incident, incidentId, severity);
  }

  if (['HIGH', 'CRITICAL'].includes((severity || '').toUpperCase())) {
    console.log(`[DELIVERY] Severity is ${severity} - attempting voice calls`);
    const message = `Critical alert: ${summary}. Check details in app.`;
    for (const userId of targets) {
      try {
        const user = await User.findById(userId);
        if (!user || !user.phone) {
          console.log(`[DELIVERY] ❌ User ${userId} has no phone number`);
          await logDeliveryAttempt(incidentId, 'CALL', severity, 1, MAX_RETRIES, 'FAILED', 'missing_phone');
          continue;
        }
        console.log(`[DELIVERY] Calling ${user.phone}`);
        await attemptCallWithRetry(user.phone, message, incidentId, severity);
      } catch (err) {
        console.error(`[DELIVERY] ❌ Error calling user ${userId}:`, err.message);
        await logDeliveryAttempt(incidentId, 'CALL', severity, 1, MAX_RETRIES, 'FAILED', err.message);
      }
    }
  } else {
    console.log(`[DELIVERY] Severity is ${severity} - skipping voice calls`);
  }
  
  console.log(`[DELIVERY] ✅ Delivery completed for incident ${incidentId}`);
}

module.exports = {
  deliverIncident,
};
