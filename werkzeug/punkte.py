"""Prüft durch Auswürfeln, ob der Letzte im Finale noch gewinnen kann, ohne dass Führen wertlos wird.

W sind die Gewichte der zwölf Wertungen, base der Anteil, den alle bekommen, letzte der höchste Einsatz der letzten drei.
Aufruf ohne Argumente: python werkzeug/punkte.py
"""
import random
W=[1.0]*4+[1.25]*5+[1.5]*3
def run(N,base,letzte,trials=30000,anz=3,seed=4):
    random.seed(seed); win=[0]*N; f=(2,1,1) if N>=8 else (2,1); abst=0
    for _ in range(trials):
        sk=[random.gauss(0,1) for _ in range(N)]; d=[0.0]*N; tot=N*(N+1)/2
        for w in W:
            pot=100*N*w; o=sorted(range(N),key=lambda i:-(sk[i]+random.gauss(0,1.2)))
            for r,i in enumerate(o): d[i]+=pot*base/N+pot*(1-base)*(N-r)/tot
        pre=sorted(range(N),key=lambda i:-d[i]); abst+=d[pre[0]]/d[pre[-1]]; m=[0]*N
        for k,i in enumerate(sorted(range(N),key=lambda i:abs(random.gauss(0,1-.15*sk[i])))): 
            if k<len(f): m[i]=f[k]
        fin=[]
        for i in range(N):
            r=pre.index(i); s=.2 if r==0 else (letzte if r>=N-anz else .4); fin.append(d[i]*(1-s+s*m[i]))
        win[pre.index(max(range(N),key=lambda i:fin[i]))]+=1
    return [round(x/trials*100,1) for x in win], round(abst/trials,2)
for N in (6,8,10):
    for b,l in ((.4,.4),(.5,.4),(.6,.4),(.5,.6),(.6,.6),(.6,.7),(.6,.8)):
        if N==6 and b>.4: continue
        w,a=run(N,b,l); print(N,'Grundanteil',b,'Pfand letzte drei bis',l,'| Platz1',w[0],'P2',w[1],'P3',w[2],'letzte drei',w[-3:],'| Erster/Letzter',a)
w,a=run(6,.4,.6); print('6 mit 60 % Pfand',w,a)
