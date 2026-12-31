# all lines with one Orpheus voice, 2 takes each -> nat/ol/<id>_<k>.wav   (olines.py leo v1 v2 v3)
import sys,json,os,soundfile as sf
sys.path.insert(0,'nat'); from orph import O
FEEL={'v1_f':'<sigh> That was my own country, wasn\'t it?','v1_g':'<sigh> Yeah, we should\'ve just stayed neutral.','v1_c2':'Sorry, Poland. <chuckle> Not really, though.'}
os.makedirs('nat/ol',exist_ok=True); o=O(4)
for v in sys.argv[2:]:
    for l in json.load(open(f'final/{v}.json')):
        for k in (0,1):
            f=f"nat/ol/{l['id']}_{k}.wav"
            x=o.say(sys.argv[1],FEEL.get(l['id'],l['text']).replace('Grenzland','Grentsland'),11+k*7)
            if x is not None: sf.write(f,x,24000); print(l['id'],k,round(len(x)/24000,2),flush=True)
print('READY',flush=True)
