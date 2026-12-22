"""Extract the bare-hand ('Con') and heated arms of Wang & Hurr 2023 (Mendeley r757g64c6b v2, CC BY 4.0)."""
import openpyxl,glob,json,os
here=os.path.dirname(os.path.abspath(__file__))
ws=openpyxl.load_workbook(glob.glob(here+'/raw/m2/*/*.xlsx')[0],data_only=True).worksheets[0]
rows=[list(r) for r in ws.iter_rows(max_row=14,values_only=True) if any(x is not None for x in r)]
assert rows[0][0]=='Tfing' and rows[0][2]=='Con'
t=[];T=[]
for r in rows[1:]:
    if r[1] is None: break
    t.append(0 if r[1]=='Baseline' else r[1]); T.append([x for x in r[2:] if x is not None])
subj=[list(x) for x in zip(*T)]
json.dump({'source':'Wang G, Hurr C. Raw data for "The application of heating film to hands reduces the decline in manual dexterity performance associated with cold exposure". Mendeley Data v2, 2023. doi:10.17632/r757g64c6b.2. CC BY 4.0. Unheated condition only.','air_c':5,'minutes':t,'finger_c_by_subject':subj},open(here+'/data/finger_air_5c.json','w'),indent=0)
print(len(subj),t,subj[0])
