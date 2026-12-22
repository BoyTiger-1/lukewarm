"""How wrong is a day-ahead hourly temperature forecast in winter?
Forecast: Open-Meteo previous-runs API (CC BY 4.0). Truth: airport ASOS thermometers via Iowa Environmental Mesonet.
80% band width chosen on Nov-Dec 2025, checked on Jan-Feb 2026."""
import urllib.request,json,csv,io,os,time,datetime as dt
import numpy as np
here=os.path.dirname(os.path.abspath(__file__)); raw=here+'/raw/wx'; os.makedirs(raw,exist_ok=True)
ST={'MSP':(44.883,-93.229),'BUF':(42.940,-78.736),'BOS':(42.361,-71.010),'ORD':(41.960,-87.932),'DEN':(39.847,-104.656),'DTW':(42.231,-83.331),'PIT':(40.485,-80.214),'BIS':(46.774,-100.748),'PANC':(61.169,-150.028),'JFK':(40.639,-73.762)}
def get(u,f):
    p=raw+'/'+f
    if not os.path.exists(p):
        b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'winter-touch-research'}),timeout=120).read(); open(p,'wb').write(b); time.sleep(1.5)
    return open(p,encoding='utf8').read()
E=[]
for s,(la,lo) in ST.items():
    f=json.loads(get(f'https://previous-runs-api.open-meteo.com/v1/forecast?latitude={la}&longitude={lo}&hourly=temperature_2m_previous_day1&start_date=2025-11-01&end_date=2026-02-28&timezone=UTC',s+'_fc.json'))['hourly']
    o=get(f'https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station={s}&data=tmpc&year1=2025&month1=11&day1=1&year2=2026&month2=3&day2=1&tz=Etc/UTC&format=onlycomma&missing=M&report_type=3',s+'_ob.csv')
    ob={}
    for r in csv.DictReader(io.StringIO(o)):
        if r['tmpc'] in ('M',''): continue
        t=dt.datetime.strptime(r['valid'],'%Y-%m-%d %H:%M'); h=(t+dt.timedelta(minutes=30)).replace(minute=0)
        if abs((t-h).total_seconds())<=900: ob[h.strftime('%Y-%m-%dT%H:00')]=float(r['tmpc'])
    n=0
    for t,x in zip(f['time'],f['temperature_2m_previous_day1']):
        if x is not None and t in ob: E.append((s,t,x,ob[t])); n+=1
    print(s,n)
cal=[a for a in E if a[1]<'2026-01']; te=[a for a in E if a[1]>='2026-01']
e=np.array([o-f for _,_,f,o in cal]); lo,hi=np.quantile(e,[.1,.9]); q=np.array([o-f for _,_,f,o in te])
out=dict(stations=len(ST),calibration_hours=len(cal),test_hours=len(te),band80=[round(float(lo),2),round(float(hi),2)],test_coverage=round(float(np.mean((q>=lo)&(q<=hi))),3),test_mae=round(float(np.mean(abs(q))),2),
 by_station={s:round(float(np.mean([lo<=o-f<=hi for a,_,f,o in te if a==s])),3) for s in ST})
json.dump(out,open(here+'/data/weather_eval.json','w'),indent=1); print(out)
