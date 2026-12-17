// Two unequal breaths, one slow weight transfer and two independent hind-leg
// adjustments. Times are seconds before the tempo multiplier.
export const idlePeriod = 10.6;
const ease = (u) => {
  const t = Math.max(0, Math.min(1, u));
  return t*t*(3-2*t);
};
function pulse(t, start, peak, hold, end) {
  return ease((t-start)/(peak-start)) * (1-ease((t-hold)/(end-hold)));
}
function breath(t) {
  return pulse(t,0,1.83,2.03,4.85) + .84*pulse(t,5.14,6.87,7.16,10.14);
}

export function sampleIdle(out, frame, motion) {
  const t = (frame.time * motion.tempo) % idlePeriod;
  // Kim Long (vòng 8c): chế độ bay theo vệt (frame.trail) cũng thở khi nghỉ – nghỉ = 1 − mức đang bay
  const rest = frame.reduceMotion ? 0 : frame.perch ? 1-frame.perch.release : frame.trail ? 1-(frame.trail.air||0) : 0;
  const cycle = t * 2*Math.PI / idlePeriod;
  out.chest = rest*motion.lift*breath(t);
  out.shoulder = rest*motion.lift*breath(t-.19);
  out.shift = rest*motion.balance*pulse(t,2.88,4.42,5.65,7.91);
  out.cradle = rest*motion.balance*pulse(t,3.24,4.79,5.8,8.23);
  out.left = rest*motion.balance*pulse(t,3.13,3.96,4.35,5.62);
  out.right = rest*motion.balance*pulse(t,6.4,7.37,7.79,9.32);
  // The pelvis follows the rib cage, then settles as the opposite leg flexes.
  out.pelvis = rest*motion.balance*.055*breath(t-.35)-.065*out.shift;
  out.phase = frame.reduceMotion ? 0 : cycle;
  return out;
}
