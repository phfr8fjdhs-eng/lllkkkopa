"""orph.py voice out.wav seed "text" ...  : Orpheus 3B (Apache-2.0), one wav per text: out_0.wav ..."""
import sys,numpy as np,soundfile as sf,onnxruntime as ort,time
M='./voice/models/orpheus/'
class O:
    def __init__(s,threads=4):
        from llama_cpp import Llama
        s.l=Llama(M+'m.gguf',n_ctx=2048,n_threads=threads,n_batch=256,verbose=False); s.v=ort.InferenceSession(M+'snac.onnx',providers=['CPUExecutionProvider'])
    def say(s,voice,text,seed=1,temp=.6):
        l=s.l; l.reset(); l.set_seed(seed); p=[128259]+l.tokenize(f'{voice}: {text}'.encode(),add_bos=True,special=False)+[128009,128260,128261,128257]; c=[]
        for t in l.generate(p,temp=temp,top_p=.9,top_k=0,min_p=0,repeat_penalty=1.1):
            if t==128258 or len(c)>=1400: break
            if t>=128266: c.append(t-128266)
        n=len(c)//7; a=np.array(c[:n*7]).reshape(n,7)-np.arange(7)*4096
        if n==0 or (a<0).any() or (a>4095).any(): return None
        q=[a[:,0],a[:,[1,4]].reshape(-1),a[:,[2,3,5,6]].reshape(-1)]
        return s.v.run(None,{i.name:x[None].astype(np.int64) for i,x in zip(s.v.get_inputs(),q)})[0].reshape(-1)
if __name__=='__main__':
    t0=time.time(); o=O(int(__import__('os').environ.get('TH','4')))
    for i,t in enumerate(sys.argv[4:]):
        x=o.say(sys.argv[1],t,int(sys.argv[3])); sf.write(sys.argv[2].replace('.wav',f'_{i}.wav'),x,24000); print(sys.argv[1],i,round(len(x)/24000,2),round(time.time()-t0,1),flush=True)
