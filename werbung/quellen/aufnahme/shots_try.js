const { steps } = require('./lib.js'), S = require('./stage.js');
const B = [['CITY', 0, 0, 30], ['PORT', 14, 3, 12], ['FACTORY', -4, -17, 12], ['CITY', -20, -8, 10], ['FACTORY', 14, -14, 8, 'f2'], ['CITY', -34, 6, 14, 'c3']];
module.exports = { G1: { run: 'runs/p1.json', ff: 1500, setup: S.genoa({ build: B, ships: [[8, 14, 0, 3], [16, 20, 1, 3], [-4, 22, 3, 2], [0, 30, 2, 2], [22, 12, 0, 5, 'luft']] }), pre: 12, dur: 6, ui: 'none',
  cam: steps([[8.9, 44.45, 4], [8.9, 44.45, 12], [8.9, 44.45, 16], [8.9, 44.45, 24], [8.9, 44.45, 40], [8.9, 44.1, 20]]) } };
