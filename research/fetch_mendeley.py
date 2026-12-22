"""Fetches the two CC BY 4.0 Mendeley datasets into research/raw/m1 and m2.

  m1  ts7g5nsptk  Sudhakaran and Kim 2024, fingertip skin thickness
  m2  r757g64c6b  Wang and Hurr 2023, hands at 5 C
Then run extract_finger_air.py. The extracted numbers are already in research/data/.
"""
import io, os, sys, urllib.request, zipfile
RAW = os.path.join(os.path.dirname(os.path.abspath(__file__)), "raw")
for name, ident in (("m1", "ts7g5nsptk"), ("m2", "r757g64c6b")):
    url = f"https://data.mendeley.com/public-api/zip/{ident}/download/2"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=300) as r:
        z = zipfile.ZipFile(io.BytesIO(r.read()))
    z.extractall(os.path.join(RAW, name))  # extractall drops absolute paths and ".." parts
    print(name, len(z.namelist()), "files")
