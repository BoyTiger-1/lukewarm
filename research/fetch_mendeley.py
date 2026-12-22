import json,sys,urllib.request,os
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0','Accept':'*/*'}),timeout=120).read()
for i in sys.argv[2:]:
    d=json.loads(get(f'https://data.mendeley.com/public-api/datasets/{i}'))
    print(i,d.get('data_licence') or d.get('licence') or [k for k in d]); o=os.path.join(sys.argv[1],i); os.makedirs(o,exist_ok=True)
    for f in d['files']:
        n=os.path.basename(f['filename']).replace(' ','_'); print('  ',n,f['size'],end=' ')
        if f['size']<3e7:
            open(os.path.join(o,n),'wb').write(get(f['content_details']['download_url']))
            print('ok')
        else: print('skip')
