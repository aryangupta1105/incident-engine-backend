const Incident = require('../models/Incident');
const IncidentLog = require('../models/IncidentLog');
const User = require('../models/User');
const { sendPushToUser } = require('./push.service');
const { callUser } = require('./call.service');

const ESCALATION_DELAY_HOURS = parseInt(process.env.ESCALATION_DELAY_HOURS || '2', 10);
const MAX_RETRIES = 2;

function shouldRetry(error) {
  if (!error) return false;
  const errorStr = (error || '').toString().toLowerCase();
  if (errorStr.includes('timeout') || errorStr.includes('econnrefused') || errorStr.includes('enotfound')) return true;
  if (errorStr.includes('5xx') || errorStr.includes('500') || errorStr.includes('502') || errorStr.includes('503')) return true;
  if (errorStr.includes('voice_call_failed') || errorStr.includes('network')) return true;
  return false;
}

async function logEscalationDelivery(incidentId, channel, severity, attempt, maxAttempts, status, error) {
  await IncidentLog.create({
    incidentId,
    action: 'ESCALATION_DELIVERY',
    metadata: { channel, severity, attempt, maxAttempts, status, error: error || null },
    createdAt: new Date(),
  });
}

async function hasBeenEscalatedBefore(incidentId) {
  const count = await IncidentLog.countDocuments({
    incidentId,
    action: 'ESCALATION_DELIVERY',
  });
  return count > 0;
}

async function attemptPushWithRetry(userId, incident, incidentId, severity) {
  let lastError = null;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const pushResult = await sendPushToUser(userId, incident);
      if (pushResult.ok) {
        await logEscalationDelivery(incidentId, 'PUSH', severity, attempt, MAX_RETRIES, 'SUCCESS', null);
        return { ok: true };
      }
      lastError = pushResult.error;
      await logEscalationDelivery(incidentId, 'PUSH', severity, attempt, MAX_RETRIES, 'FAILED', lastError);
      if (!shouldRetry(lastError) || attempt === MAX_RETRIES) break;
    } catch (err) {
      lastError = err.message;
      await logEscalationDelivery(incidentId, 'PUSH', severity, attempt, MAX_RETRIES, 'FAILED', lastError);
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
        await logEscalationDelivery(incidentId, 'CALL', severity, attempt, MAX_RETRIES, 'SUCCESS', null);
        return { ok: true };
      }
      lastError = callResult.error;
      await logEscalationDelivery(incidentId, 'CALL', severity, attempt, MAX_RETRIES, 'FAILED', lastError);
      if (!shouldRetry(lastError) || attempt === MAX_RETRIES) break;
    } catch (err) {
      lastError = err.message;
      await logEscalationDelivery(incidentId, 'CALL', severity, attempt, MAX_RETRIES, 'FAILED', lastError);
      if (!shouldRetry(lastError) || attempt === MAX_RETRIES) break;
    }
  }
  return { ok: false, error: lastError };
}

async function getEscalationCandidates() {
  const delayMs = ESCALATION_DELAY_HOURS * 60 * 60 * 1000; // Convert hours to milliseconds
  const threshold = new Date(Date.now() - delayMs);

  const incidents = await Incident.find({
    severity: { $in: ['HIGH', 'CRITICAL'] },
    status: 'OPEN',
    acceptedBy: { $ne: null },
    createdAt: { $lte: threshold },
  });

  const candidates = [];
  for (const incident of incidents) {
    const alreadyEscalated = await hasBeenEscalatedBefore(incident._id);
    if (!alreadyEscalated) {
      candidates.push(incident);
    }
  }

  return candidates;
}

async function performEscalation(incident) {
  if (!incident) return;
  const { resolverGroup = [], severity, summary, _id: incidentId } = incident;
  const targets = Array.isArray(resolverGroup) ? resolverGroup : [];

  for (const userId of targets) {
    await attemptPushWithRetry(userId, incident, incidentId, severity);
  }

  if (['HIGH', 'CRITICAL'].includes((severity || '').toUpperCase())) {
    const message = `Escalation: Critical alert: ${summary}. Check details in app immediately.`;
    for (const userId of targets) {
      try {
        const user = await User.findById(userId);
        if (!user || !user.phone) {
          await logEscalationDelivery(incidentId, 'CALL', severity, 1, MAX_RETRIES, 'FAILED', 'missing_phone');
          continue;
        }
        await attemptCallWithRetry(user.phone, message, incidentId, severity);
      } catch (err) {
        await logEscalationDelivery(incidentId, 'CALL', severity, 1, MAX_RETRIES, 'FAILED', err.message);
      }
    }
  }
}

module.exports = {
  getEscalationCandidates,
  performEscalation,
  hasBeenEscalatedBefore,
};
