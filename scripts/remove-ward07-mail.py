from pathlib import Path
import re

index = Path('index.html')
source = index.read_bytes()
nl = b'\r\n' if b'\r\n' in source else b'\n'
anchor = b'async function loadLettersM(){' + nl
hook_start = b'/* ib-ward07-native-hook */' + nl
hook_end = b'}catch(e){console.warn("Ward VII initialization skipped");}' + nl
prefix, rest = source.split(anchor + hook_start)
hook, tail = rest.split(hook_end)
assert b'window.IBWard07Host.install(' in hook
entry_start = b'<!-- ib-ward07-entry -->' + nl
entry_end = b'<!-- /ib-ward07-entry -->' + nl
head, remainder = tail.split(entry_start)
scripts, suffix = remainder.split(entry_end)
entries = scripts.splitlines()
assert len(entries) == 12 and all(re.fullmatch(rb'<script src="\./assets/ward07/ward07-[a-z-]+\.js"></script>', line) for line in entries)
updated = prefix + anchor + head + suffix
assert not re.search(rb'ward07|ward vii|ward07-stationery', updated, re.I)
for marker in (b'id="sec-letters-box"', b'id="m-letter-req"', b'id="m-letter-write"',
               b'function _ltrFwdM(', b'function _favAddLetterM(', b'assets/pulsation/host.css', b'assets/pulsation/desk.js'):
    assert source.count(marker) == updated.count(marker) > 0, marker
readme = Path('README.md')
doc = readme.read_bytes()
phrase = '第七病房不替换已有 Ward VII 信箱；本次是桌面接入，不表示所有应用内页已换肤。'.encode()
assert doc.count(phrase) == 1
new_doc = doc.replace(phrase, '桌面主题只更改桌面，不替换应用内页。'.encode())
index.write_bytes(updated)
readme.write_bytes(new_doc)
print('Removed only the Ward VII mailbox hook and scripts; native mailbox and Pulsation entries retained.')
