// ranking for v4 only: the same run, no pictures (3 samples per second of video)
const fs=require('fs'),{open,begin,forward,log}=require('./capture.js'),S=Object.assign({id:'v4'},require('./shots_v4.js').v4);
(async()=>{const o=await open(S);await begin(o,S);let ex=0,tk=await o.ev(()=>G.debug.game.ticks);const track=[];
for(let i=0;i<390;i++){ex+=34*Math.exp(.262*i/30)/3;if(i%10===9){await forward(o,Math.round(tk+ex));track.push(await o.ev('('+S.each.toString()+')()'));log(i,JSON.stringify(track[track.length-1].top.slice(0,2)));}}
fs.writeFileSync('shots/v4.top.json',JSON.stringify({fps:3,frames:track}));fs.renameSync('shots/v4.part.mp4','shots/v4.mp4');log('done');await o.browser.close();process.exit();})();
