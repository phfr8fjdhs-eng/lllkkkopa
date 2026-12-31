// helpers for shot lists (run in node, turned into code for the page)
const fn = (f, ...a) => Object.assign(() => 0, { toString: () => '(' + f.toString() + ')', call0: '(' + f.toString() + ')(' + a.map((x) => JSON.stringify(x)).join(',') + ')' });
// code for `setup`/`run`: a function with fixed arguments
exports.code = (f, ...a) => ({ toString: () => '()=>(' + f.toString() + ')(' + a.map((x) => JSON.stringify(x)).join(',') + ')' });
// camera keys in lon/lat: [t, lon, lat, z, ease]
exports.geo = (L) => Object.assign(() => 0, { toString: () => '(()=>{const L=' + JSON.stringify(L) + '.map(k=>{const p=__v.ll(k[1],k[2]);return {t:k[0],x:p[0],y:p[1],z:k[3],ease:k[4]}});return (t)=>__v.camAt(L,t)})()' });
exports.steps = (L) => Object.assign(() => 0, { toString: () => '(t)=>{const L=' + JSON.stringify(L) + ';const e=L[Math.min(L.length-1,Math.floor(t+0.01))];const p=__v.ll(e[0],e[1]);return {x:p[0],y:p[1],z:e[2]}}' });
