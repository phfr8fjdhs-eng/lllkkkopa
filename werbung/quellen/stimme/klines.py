import json,sys,soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro("models/kokoro/kokoro-v1.0.onnx","models/kokoro/voices-v1.0.bin")
for v in ("v2","v3","v1"):
    for l in json.load(open(f"final/{v}.json")):
        x,sr=k.create(l["text"].replace("Grenzland","Grentsland"),voice=sys.argv[1],speed=1.05,lang="en-us");sf.write(f"nat/raw_{l['id']}.wav",x,sr)
