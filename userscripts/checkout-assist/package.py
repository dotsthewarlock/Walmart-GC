from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parent
names = ('walmart-checkout-assist.user.js', 'README.md', 'CHANGELOG.md')
out = root / 'walmart-checkout-assist-v0.1.0.zip'
with ZipFile(out, 'w', ZIP_DEFLATED) as z:
    for name in names:
        z.write(root / name, name)
with ZipFile(out) as z:
    assert z.testzip() is None
    assert tuple(z.namelist()) == names
print(out)
