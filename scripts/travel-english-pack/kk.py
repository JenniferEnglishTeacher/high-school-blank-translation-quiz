"""KK phonetic symbols from the CMU dictionary (pip install cmudict). say_kk("sweater") -> [ˈswɛtɚ]"""
import re,cmudict
D=cmudict.dict()
V=dict(AA="ɑ",AE="æ",AH="ʌ",AO="ɔ",AW="aʊ",AY="aɪ",EH="ɛ",ER="ɝ",EY="e",IH="ɪ",IY="i",OW="o",OY="ɔɪ",UH="ʊ",UW="u")
C=dict(B="b",CH="tʃ",D="d",DH="ð",F="f",G="g",HH="h",JH="dʒ",K="k",L="l",M="m",N="n",NG="ŋ",P="p",R="r",S="s",SH="ʃ",T="t",TH="θ",V="v",W="w",Y="j",Z="z",ZH="ʒ")
ON={"PR","PL","BR","BL","TR","DR","KR","KL","GR","GL","FR","FL","THR","SHR","SP","ST","SK","SM","SN","SW","SL","TW","KW","SPR","SPL","STR","SKR","SKW","KY","MY","FY","PY","BY","HHY"}
# strong everyday form where the dictionary lists another one first, and words it lacks
FIX={"a":"AH0","an":"AE1 N","the":"DH AH0","waterskiing":"W AO1 T ER0 S K IY2 IH0 NG","tv":"T IY1 V IY1","ok":"OW1 K EY1","u.s.":"Y UW1 EH1 S","i":"AY1","v":"V IY1","u":"Y UW1","s":"EH1 S","read":"R IY1 D","credit":"K R EH1 D IH0 T","library":"L AY1 B R EH2 R IY0","caribbean":"K AE2 R AH0 B IY1 AH0 N",
 "every":"EH1 V R IY0","awful":"AO1 F AH0 L","bought":"B AO1 T","coffee":"K AO1 F IY0","cost":"K AO1 S T","and":"AE1 N D","closet":"K L AA1 Z IH0 T","excuse":"IH0 K S K Y UW1 Z","here":"HH IH1 R","live":"L IH1 V","use":"Y UW1 Z",
 "refund":"R IY1 F AH2 N D","subject":"S AH1 B JH IH0 K T","thirty":"TH ER1 T IY0","restaurant":"R EH1 S T ER0 AH0 N T","restaurants":"R EH1 S T ER0 AH0 N T S","sometimes":"S AH1 M T AY2 M Z","wanted":"W AA1 N T IH0 D","hospital":"HH AA1 S P IH0 T AH0 L",
 "ingredient":"IH0 N G R IY1 D IY0 AH0 N T","inside":"IH0 N S AY1 D","friday":"F R AY1 D EY2","saturday":"S AE1 T ER0 D EY2","snorkeling":"S N AO1 R K AH0 L IH0 NG","email":"IY1 M EY2 L","baseball":"B EY1 S B AO2 L","of":"AH0 V","minute":"M IH1 N IH0 T","minutes":"M IH1 N IH0 T S",
 "ticket":"T IH1 K IH0 T","practice":"P R AE1 K T IH0 S","practiced":"P R AE1 K T IH0 S T","fitness":"F IH1 T N IH0 S","ing":"IH1 NG"}
def phones(w):
    w=w.lower()
    if w in FIX: return FIX[w].split()
    if w in D: return D[w][0]
    if w.endswith("'s") and w[:-2] in D:
        p=D[w[:-2]][0]; return p+(["IH0","Z"] if p[-1] in("S","Z","SH","CH","JH","ZH") else ["S"] if p[-1] in("P","T","K","F","TH") else ["Z"])
    raise SystemExit(f"no pronunciation for {w}: add it to FIX in kk.py")
def fit(w,P):                                                                  # endings as KK writes them: beaches, excited, biggest
    if len(P)>3 and P[-2]=="AH0" and re.search("(es|ed)$",w): P=P[:-2]+["IH0",P[-1]]
    if P[-3:]==["AH0","S","T"]: P=P[:-3]+["IH0","S","T"]
    out=[]
    for i,p in enumerate(P): out+=["AH0","R"] if p=="ER0" and i+1<len(P) and P[i+1][-1].isdigit() else [p]   # around, terrific, favorite
    return out
def one(w):
    P=fit(w.lower(),phones(w)); P=["IY0" if p=="IY2" and n>=len(P)-2 else p for n,p in enumerate(P)]; vow=[i for i,p in enumerate(P) if p[-1].isdigit()]; mark={}
    if len(vow)>1:
        for n,i in enumerate(vow):
            if P[i][-1]=="0": continue
            lo=vow[n-1]+1 if n else 0; k=i
            while k>lo and P[k-1]!="NG" and (k==i or "".join(P[k-1:i]) in ON or n==0): k-=1
            mark[k]="ˈ" if P[i][-1]=="1" else "ˌ"
    out=""
    for i,p in enumerate(P):
        out+=mark.get(i,"")
        if p[-1].isdigit(): out+={"AH0":"ə","ER0":"ɚ","IY0":"ɪ"}.get(p) or V[p[:-1]]
        else: out+=C[p]
    return out
def say_kk(s): return "["+" ".join(one(w) for w in re.findall(r"U\.S\.|[A-Za-z][A-Za-z']*",s))+"]"
if __name__=="__main__":
    import sys; print(*(say_kk(x) for x in sys.argv[1:]))
