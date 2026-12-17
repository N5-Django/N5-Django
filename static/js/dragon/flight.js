// Seconds at normal playback. Angles in radians. Height is a fraction of the viewport.
export const poses = [
  // time, height, pitch, arm fold, hind tuck, hind reach, load, turn
  [0,     0,     0,     0,    0,    0,    0,    0],
  [.17,   0,    -.06,   0,    .25,  0,    1,    0],
  [.36,   .071,  .43,   .06, -.34,  .50,  0,    .27],
  [.63,   .178,  .23,   .71,  .16,  0,    0,    .90],
  [.93,   .144, -.19,   1,    .92,  0,    0,    1],
  [1.2,   .098, -.31,   .72,  .96,  .09,  0,    .93],
  [1.46,  .049,  .09,   .08,  .23,  .94,  0,    .48],
  [1.70,  0,     0,     0,    0,    .37,  0,    0],
  [1.83,  0,     0,     0,    0,    .12,  .82,  0],
  [2.08,  0,     0,     0,    0,    0,    0,    0],
  [2.54,  0,     0,     0,    0,    0,    0,    0],
];
export const duration = poses.at(-1)[0];
const ease = (x,a,b) => {
  const t = Math.max(0, Math.min(1, (x-a)/(b-a)));
  return t*t*(3-2*t);
};
const mix = (a,b,t) => a+(b-a)*t;

// Monotone cubic interpolation keeps velocity continuous without overshooting contact poses.
function channel(time, k) {
  const i = poses.findIndex(row => row[0] >= time);
  if (i <= 0) return poses[i === 0 ? 0 : poses.length-1][k];
  const a = poses[i-1], b = poses[i], dt = b[0]-a[0], t = (time-a[0])/dt;
  const slope = (a,b) => (b[k]-a[k])/(b[0]-a[0]);
  const tangent = (j) => {
    if (j === 0 || j === poses.length-1) return 0;
    const l = slope(poses[j-1],poses[j]), r = slope(poses[j],poses[j+1]);
    return l*r > 0 ? 2*l*r/(l+r) : 0;
  };
  return mix(a[k],b[k],t*t*(3-2*t)) + dt*t*(1-t)*((1-t)*tangent(i-1)-t*tangent(i));
}

export function sampleFlight(out, time, from, to, width, height, motion) {
  const dx = to.x-from.x;
  const cross = ease(Math.abs(dx)/width,.10,.32);
  const inward = from.x > 0 ? -1 : 1;
  const sign = mix(inward,Math.sign(dx),cross);

  // A continuous sweep instead of stopping at the outer edge of the arc.
  const radius = Math.min(width*(width<620 ? .22 : .30),height*.53);
  const lift = Math.min(height*.19*motion.rise, Math.max(.065*height,.21*height-from.y));
  function position(t, path, i) {
    const travel = ease(t,.205,1.69);
    const arc = Math.sin(Math.PI*travel);
    const bow = sign*radius*arc*(1-cross);
    const launch = ease(t,.205,.64)*(1-ease(t,.64,1.50));
    const clear = sign*Math.min(Math.max(0,width-630)*.18,height*.16)*launch;
    const crest = channel(t,1)/.178;
    const y = mix(from.y,to.y,ease(t,.66,1.69));
    path[i] = mix(from.x,to.x,travel)+bow+clear;
    path[i+1] = y + lift*crest;
  }
  // Sample the route in flight time so Studio scrubbing and GLB baking
  // can reconstruct the same trailing spine without a prior rendered frame.
  const path = out.path ??= new Float64Array(52);
  for (let i=0;i<25;i++) position(time+.10-i*.04,path,2*i);
  position(time,path,50);
  out.x = path[50];
  out.y = path[51];
  const turn = channel(time,7);
  const gaze = mix(sign*1.08*Math.cos(Math.PI*ease(time,.52,1.38)),
    Math.atan2(path[0]-path[10],height*.044),cross);
  const yaw = mix(from.yaw,to.yaw,ease(time,.29,1.63));
  out.yaw = mix(yaw,Math.PI/2-gaze,turn);
  out.pathScale = height;
  out.air = ease(time,.205,.69)*(1-ease(time,1.23,1.70));
  out.release = ease(time,.20,.48)*(1-ease(time,1.42,1.70));
  out.waveTime = time;
  out.lean = channel(time,2);
  out.fold = channel(time,3);
  out.hind ??= [0,0];
  out.hind[0] = channel(time,4);
  out.hind[1] = channel(time-.075,4);
  out.reach = channel(time,5);
  out.load = channel(time,6);
  out.clock = time;
  out.bearing = sign;
  return out;
}

// A scroll gesture selects a destination. The clock owns the performance.
// Between cards the dragon can cruise, then finish its approach even if scrolling stops.
export function createPilot() {
  let from, target, origin, destination, lastScroll, landedAt, lastContact, transition;
  let clock = 0, still = 0, cruise = 0, rate = 1;
  const out = { live: true }, aim = {};
  // Keep the actual route when scrolling changes the destination mid-flight.
  // Resample by flight time so the delay is independent of frame rate.
  const history = new Float64Array(3*160);
  let cursor = 0, size = 0, elapsed = 0;
  function record(dt, duration) {
    elapsed += dt/duration;
    const index = cursor*3;
    history[index] = elapsed;
    history[index+1] = aim.x;
    history[index+2] = aim.y;
    cursor = (cursor+1)%160;
    size = Math.min(size+1,160);
    let newer = index, age = 1;
    for (let i=3;i<25;i++) {
      const t = elapsed+.10-i*.04;
      while (age < size && history[newer] > t) {
        newer = (newer+history.length-3)%history.length;
        age++;
      }
      if (history[newer] > t) break;
      const later = (newer+3)%history.length;
      const f = (t-history[newer])/Math.max(1e-6,history[later]-history[newer]);
      const memory = .82*ease(aim.clock,.25,.62)*ease(i,3,7)*ease(t,0,.16);
      for (let k=0;k<2;k++) {
        const pos = mix(history[newer+1+k],history[later+1+k],f);
        aim.path[2*i+k] = mix(aim.path[2*i+k],pos,memory);
      }
    }
  }
  return function update(stops, sy, w, h, dt, motion, reduced) {
    const anchor = s => ({ x:s.x, y:h/2-(s.screenTop ?? s.top-sy), yaw:s.yaw });
    const distance = i => Math.abs(stops[i].top-sy-h*.48);
    let nearest = 0;
    for (let i=1;i<stops.length;i++) if (distance(i)<distance(nearest)) nearest=i;
    still = sy === lastScroll ? still+dt : 0;
    lastScroll = sy;
    if (!stops[origin] || reduced) {
      origin = nearest;
      landedAt = stops[origin].top-h*.48;
      clock = cruise = 0;
      transition = null;
    }
    const inView = y => y <= .145*h && y >= -.33*h;
    // Scrolling the new card into its resting position is still part of
    // landing. Only leave again once scrolling takes the dragon away.
    if (clock >= 1.70 && stops[destination]) {
      const center = stops[destination].top-h*.48;
      if (Math.abs(sy-center) < Math.abs(lastContact-center)) lastContact = sy;
    }
    if (clock >= 1.72 && stops[destination] && Math.abs(sy-lastContact) > .08*h) {
      transition = { ...out, hind:[...out.hind], path:out.path.slice(), elapsed:0 };
      origin = destination;
      landedAt = lastContact;
      clock = cruise = 0;
    }
    const rest = anchor(stops[origin]);
    if (!clock) {
      const center = stops[origin].top-h*.48;
      if (Math.abs(sy-center) < Math.abs(landedAt-center)) landedAt = sy;
      const dir = Math.sign(sy-landedAt);
      const next = nearest !== origin ? nearest : origin+dir;
      if (reduced || !stops[next] || (Math.abs(sy-landedAt)<.025*h && inView(rest.y))) {
        transition = null;
        return sampleFlight(out,0,rest,rest,w,h,motion);
      }
      size = elapsed = 0;
      rate = 1;
      from = { x:out.x ?? rest.x, y:Math.min(.1*h,Math.max(-.15*h,out.y ?? rest.y)), yaw:out.yaw ?? rest.yaw };
      destination = next;
      target = anchor(stops[next]);
      target.y = Math.max(-.19*h,Math.min(.11*h,target.y));
    }
    // A partial gesture may return to its original card. Do not retrigger until
    // the page has moved away from the new contact position.
    if (!stops[destination] || nearest !== origin || (still > .26 && inView(rest.y))) destination = nearest;
    const goal = anchor(stops[destination]);
    const near = inView(goal.y);
    if (clock > 1.09 && (!near || (Math.abs(target.x-goal.x) > .22*w && clock>1.4))) {
      transition = { ...out, hind:[...out.hind], path:out.path.slice(), elapsed:0 };
      cruise = Math.max(0,(out.waveTime-.88)/motion.tempo);
      from = { ...out };
      clock = .88;
      rate = 0;
    }
    for (const k of ['x','y','yaw']) {
      const value = k === 'y' ? Math.max(-.19*h,Math.min(.11*h,goal.y)) : goal[k];
      target[k] = mix(target[k],value,1-Math.exp(-dt*9));
    }
    // Ease into a moving glide instead of clamping the timeline for a
    // single frame. Resume gradually, keeping the travelling wave continuous.
    const advance = dt/motion.duration;
    const canLand = near && (clock > .98 || distance(destination) < .18*h || still > .16);
    const requested = canLand ? 1 : 1-ease(clock,.54,.93);
    rate = mix(rate,requested,1-Math.exp(-advance*10));
    clock += advance*rate;
    cruise += dt*(1-rate);
    sampleFlight(aim,clock,from,target,w,h,motion);
    const lock = ease(clock,1.27,1.70);
    if (near && lock > 0) {
      // Blend only the remaining tracking error. The height arc is intact.
      aim.x += (goal.x-target.x)*lock;
      aim.y += (goal.y-target.y)*lock;
      aim.yaw += (goal.yaw-target.yaw)*lock;
    }
    aim.waveTime += cruise*motion.tempo;
    if (cruise) {
      const settle = 1-ease(clock,.88,1.45);
      const glide = cruise*1.42;
      const drift = ease(cruise,0,.66)*settle;
      const radius = Math.min(w*.135,h*.19);
      aim.x += drift*radius*(Math.sin(glide) - .48*aim.x/w);
      aim.y += .045*h*Math.sin(glide*1.45)*drift;
      aim.yaw = mix(aim.yaw, Math.PI/2-.91*Math.cos(glide),drift);
      aim.lean += (.16+.14*Math.cos(glide*1.45))*drift;
    }
    const follow = mix(1-Math.exp(-dt*16),1,ease(clock,1.30,1.70));
    aim.yaw = mix(out.yaw ?? aim.yaw,aim.yaw,follow);
    aim.x = mix(out.x ?? aim.x,aim.x,follow);
    aim.y = mix(out.y ?? aim.y,aim.y,follow);
    aim.bearing = mix(out.bearing ?? aim.bearing,aim.bearing,follow);
    if (transition) {
      transition.elapsed += dt;
      const t = ease(transition.elapsed,0,.38);
      // Reversing mid-flight keeps the body on the previous phase while the
      // destination changes. A new takeoff retains its own contact timing.
      if (clock >= .88) aim.clock = mix(transition.clock,aim.clock,t);
      for (const key of ['x','y','yaw','air','lean','load','fold','release','reach','bearing']) {
        aim[key] = mix(transition[key],aim[key],t);
      }
      for (let j=0;j<2;j++) aim.hind[j] = mix(transition.hind[j],aim.hind[j],t);
      for (let j=0;j<aim.path.length;j++) aim.path[j] = mix(transition.path[j],aim.path[j],t);
      if (t === 1) transition = null;
    }
    record(dt,motion.duration);
    Object.assign(out,aim);
    if (clock < 1.72 || lastContact == null) lastContact = sy;
    if (clock >= duration) {
      origin = destination;
      landedAt = sy;
      clock = cruise = 0;
    }
    return out;
  };
}
