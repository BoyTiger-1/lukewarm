import sys,openpyxl
for p in sys.argv[1:]:
    wb=openpyxl.load_workbook(p,read_only=True,data_only=True)
    print('#####',p)
    for ws in wb:
        print('--',ws.title,ws.max_row,ws.max_column)
        for i,r in enumerate(ws.iter_rows(values_only=True)):
            if i>7: break
            print([x for x in r[:16]])
