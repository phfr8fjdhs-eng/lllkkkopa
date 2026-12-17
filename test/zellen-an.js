// Plan 5: run any test with the switch «Stücke 4×4» (opts.zellen) on in every game it makes:
//   node -r ./test/zellen-an.js test/lang.js
// It only acts in «Langes Spiel» (game.zell = lang && zellen). Loaded before the test, it wraps G.Game
// when src/03_game.js defines it.
const G = globalThis.G = globalThis.G || {};
let Game = null;
Object.defineProperty(G, 'Game', {
  configurable: true, enumerable: true,
  get() { return Game; },
  set(v) { Game = new Proxy(v, { construct(T, args, nt) { args[1] = Object.assign({}, args[1], { zellen: true }); return Reflect.construct(T, args, nt === Game ? T : nt); } }); }
});
process.on('exit', () => { if (process.env.ZELLEN_ZEIG !== '0') console.log('(mit Zellen: opts.zellen in jedem Spiel)'); });
