#!/usr/bin/env python3
"""Prepare an EXACT GitHub release file set from a separately signed, validated APK. No credential access."""
import argparse,hashlib,json,pathlib,re,shutil
p=argparse.ArgumentParser()
p.add_argument('apk',type=pathlib.Path);p.add_argument('--name',required=True);p.add_argument('--code',required=True,type=int)
p.add_argument('--notes',required=True);p.add_argument('--out',required=True,type=pathlib.Path)
a=p.parse_args()
if not re.fullmatch(r'\d{1,5}(?:\.\d{1,5}){1,3}',a.name) or not (0<a.code<2147483648):p.error('invalid version')
data=a.apk.read_bytes()
if len(data)>70*1024*1024 or not data.startswith(b'PK'):p.error('not a supported APK archive')
d=hashlib.sha256(data).hexdigest();name='xiaogitbook-'+a.name+'.apk';a.out.mkdir(parents=True,exist_ok=True)
if a.apk.resolve()!=(a.out/name).resolve():shutil.copyfile(a.apk,a.out/name)
m=dict(schema=1,packageName='studio.gitnote.paper',versionCode=a.code,versionName=a.name,apkUrl='https://github.com/WangShen007/xiaogitbook/releases/download/v'+a.name+'/'+name,sizeBytes=len(data),sha256=d,notes=a.notes)
(a.out/'update.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
(a.out/'SHA256SUMS.txt').write_text(d+'  '+name+'\n',encoding='utf8')
print(name, len(data), d)
