const J = (s) => Object.assign(() => 0, { toString: () => s }), f = (s) => ({ toString: () => '()=>{' + s + '}' });
const geo = (L) => J('(t)=>__v.camAt(' + JSON.stringify(L) + '.map(k=>{const p=__v.ll(k[1],k[2]);return {t:k[0],x:p[0],y:p[1],z:k[3],ease:k[4]}}),t)');
const R = (o) => Object.assign({ run: 'runs/q7.json', ui: 'none', fog: false, focus: [0.5, 0.5] }, o);     // the real game, orders replayed
module.exports = {
  v1_a: R({ ff: 6, dur: 4, speed: 1, cam: geo([[0, 10, 48.5, 0.9], [0.8, 10, 48.5, 1], [2.8, 8.3, 46.9, 16], [4, 8.3, 46.9, 18, 'out']]) }),
  v1_b: R({ ff: 6, dur: 8, speed: 16, cam: geo([[0, 8.6, 47, 11], [3, 9.5, 47.5, 6], [8, 10.4, 49, 3.6, 'lin']]) }),
  v1_c2: R({ ff: 2300, dur: 9, speed: 11, cam: geo([[0, 12.6, 43, 3.6], [9, 13.0, 42.2, 3.9, 'lin']]) }),
  v1_c: R({ ff: 2740, dur: 9, speed: 17, cam: geo([[0, 18.8, 52, 3.9], [9, 19.8, 51.8, 3.6, 'lin']]) }),
  // video 2: the same start, the same camera, two ways to play (two real games from one seed)
  v2_1x: R({ run: 'runs/fight.json', ff: 6, dur: 8, speed: 20, focus: [0.472, 0.443], cam: geo([[0, 8.8, 47, 9], [3.5, 9.2, 47, 5], [8, 9.8, 48, 3.6, 'lin']]) }),
  v2_1y: R({ ff: 6, dur: 8, speed: 20, focus: [0.472, 0.443], cam: geo([[0, 8.8, 47, 9], [3.5, 9.2, 47, 5], [8, 9.8, 48, 3.6, 'lin']]) }),
  v2_2x: R({ run: 'runs/all.json', ff: 1985, dur: 9, speed: 10, focus: [0.472, 0.443], cam: geo([[0, 10, 50.2, 3.9], [9, 10.2, 50, 3.5, 'lin']]) }),
  v2_2y: R({ ff: 1985, dur: 9, speed: 10, focus: [0.472, 0.443], cam: geo([[0, 10, 50.2, 3.9], [9, 10.2, 50, 3.5, 'lin']]) }),
  // the same game from tick 12000 on: every soldier sent away (runs/over.json), the empire falls
  v1_d: R({ setup: f('ST.map(1.5, 1)'), run: 'runs/over.json', ff: 12380, dur: 9, speed: 8, cam: geo([[0, 7.2, 49.5, 2.6], [9, 7.8, 48.2, 3.1, 'lin']]) }),
  v1_g_real: R({ run: 'runs/over.json', ff: 13170, dur: 6, speed: 1, cam: J('(t,g)=>{const h=g.human;if(!window.P0)window.P0=[h.nameX,h.nameY];return __v.camAt([{t:0,x:P0[0],y:P0[1],z:9},{t:6,x:P0[0],y:P0[1],z:2.4,ease:"sine"}],t)}') }),
  v2_0: R({ setup: f('ST.map(1.6)'), run: 'runs/over.json', ff: 12330, dur: 6, speed: 17, focus: [0.472, 0.443], cam: geo([[0, 11, 49, 1.55], [6, 11, 49, 1.7, 'lin']]) }),
  v2_9: R({ setup: f('ST.map(1.7)'), ff: 30, dur: 12, speed: 100, cam: geo([[0, 9, 48, 3], [4, 11, 49, 1.7], [12, 11, 48.6, 1.15, 'lin']]) }),
};
