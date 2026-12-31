const J = (s) => Object.assign(() => 0, { toString: () => s });
const top = J(`()=>{const g=G.debug.game,l=g.players.filter(p=>p&&p.alive&&p.type!==G.PT.BOT).sort((a,b)=>b.tiles-a.tiles);return {tick:g.ticks,min:+((g.ticks-g.playStart)/600).toFixed(1),alive:l.length,winner:g.winner?g.winner.name:null,top:l.slice(0,5).map(p=>({name:p.name,flag:p.flag,color:'rgb('+[p.r,p.g,p.b].map(Math.round).join(',')+')',share:+(p.tiles/g.map.landTiles).toFixed(4)}))}}`);
const geo = (L) => J('(t)=>__v.camAt(' + JSON.stringify(L) + '.map(k=>{const p=__v.ll(k[1],k[2]);return {t:k[0],x:p[0],y:p[1],z:k[3],ease:k[4]}}),t)');
const W = (o) => Object.assign({ run: 'runs/world.json', ff: 3, ui: 'none', fog: false, each: top, trackName: '.top.json', cfg: { name: ' ', flag: '' }, settle: 30000, setup: J('()=>{ST.map(1.7)}') }, o);
module.exports = {
  // no person plays: 60 minutes of the game in 12 s, slow at first (the land grab), then ever faster
  v4: W({ dur: 13, speed: (t) => 34 * Math.exp(0.262 * t), cam: geo([[0, 14, 48.5, 1.15], [5, 16, 47, 0.9], [13, 22, 42, 0.5, 'io']]) }),
  v4t: W({ dur: 2, speed: (t) => 34 * Math.exp(0.262 * t), cam: geo([[0, 14, 48.5, 1.15], [5, 16, 47, 0.9], [13, 22, 42, 0.5, 'io']]) }),
};
