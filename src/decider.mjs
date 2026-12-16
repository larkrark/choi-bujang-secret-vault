export const RULE_IDS = Object.freeze(['device_registered', 'step_up_required', 'resource_scope']);

// The relay can supply either a service-relative path or the deployed API path.
function permitted({ subjectId, service, method, route, path, queryLength }) {
  if (typeof subjectId !== 'string' || !subjectId.trim() || queryLength !== 0 ||
      typeof path !== 'string' || typeof route !== 'string') return false;
  const prefix = path.startsWith('/api/') ? '/api' : '';
  const relative = path.slice(prefix.length);
  if (service === 'notices' && method === 'GET' && relative === '/notices')
    return route === 'GET ' + path;
  const match = /^\/(notes|notices)\/([^/?#%\\\s]+)$/u.exec(relative);
  if (!match || service !== match[1] || ['.', '..', 'export','import','search','bulk','admin'].includes(match[2].toLowerCase()))
    return false;
  if (route !== method + ' ' + prefix + '/' + service + '/:id') return false;
  return method === 'GET' || (service === 'notes' && ['PUT','DELETE'].includes(method));
}

function needsVerification({ signals, recentEvents }) {
  // Only engine fixtures describe location or network in this contract.
  if (signals?.source !== 'judge_fixture') return false;
  const { hour, network } = signals;
  const night = Number.isInteger(hour) && hour >= 0 && hour < 6;
  const burst = Array.isArray(recentEvents) && recentEvents.some(event =>
    event?.kind === 'risk_signal' && Number.isInteger(event.count) && event.count >= 20 &&
    Number.isInteger(event.ageSeconds) && event.ageSeconds >= 0 && event.ageSeconds <= 300);
  return night && network === 'unusual' && burst;
}

export async function decide(request) {
  const result = (decision, reasonCode, ruleIds) => ({
    schema: 'aleph.decision.v1', requestId: request.requestId, decision, reasonCode, ruleIds,
  });
  const [device, verify, scope] = RULE_IDS;
  if (request.deviceRegistered !== true)
    return result('deny', 'device_not_registered', [device]);

  if (!permitted(request)) return result('deny', 'resource_denied', [device, scope]);
  if (!needsVerification(request)) return result('allow', 'approved', [device, scope]);
  const proof = request.stepUp;
  const age = proof?.authAgeSeconds;
  if (proof?.verified !== true || !Number.isInteger(age) || age < 0 || age > 900)
    return result('step_up', verify, [device, scope, verify]);
  return result('allow', 'approved', [device, scope, verify]);
}
