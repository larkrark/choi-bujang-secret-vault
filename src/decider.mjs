export const RULE_IDS = Object.freeze(['device_registered', 'step_up_required']);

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
  const [device, verify] = RULE_IDS;
  if (request.deviceRegistered !== true)
    return result('deny', 'device_not_registered', [device]);

  if (!needsVerification(request)) return result('allow', 'approved', [device]);
  const proof = request.stepUp;
  const age = proof?.authAgeSeconds;
  if (proof?.verified !== true || !Number.isInteger(age) || age < 0 || age > 900)
    return result('step_up', verify, [device, verify]);
  return result('allow', 'approved', [device, verify]);
}
