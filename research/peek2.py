import sys,openpyxl,glob
p=glob.glob('raw/m2/*/*.xlsx')[0]
for ws in openpyxl.load_workbook(p,data_only=True):
    for r in ws.iter_rows(max_row=70,values_only=True):
        if any(x is not None for x in r): print([x for x in r])
