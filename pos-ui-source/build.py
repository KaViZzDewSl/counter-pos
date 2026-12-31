import base64,os,json
S=os.path.dirname(os.path.abspath(__file__)); A=S+'/assets'; R=S+'/src'; K=A
b64=lambda p,m: f'data:{m};base64,'+base64.b64encode(open(p,'rb').read()).decode()
fonts=open(A+'/fonts.css',encoding='utf8').read()
css=open(R+'/pos.css',encoding='utf8').read(); body=open(R+'/body.html',encoding='utf8').read()
asset={'logo':b64(A+'/logo512.webp','image/webp'),'logo_body':b64(A+'/logo_body.webp','image/webp'),'glow':b64(A+'/glow.webp','image/webp')}
import glob
for f in sorted(glob.glob(A+'/w_*.webp')): asset[os.path.basename(f)[:-5]]=b64(f,'image/webp')
for k,v in {'%%LOGO%%':asset['logo'],'%%LOGO_BODY%%':asset['logo_body'],'%%GLOW%%':asset['glow']}.items(): body=body.replace(k,v)
js='const ASSET='+json.dumps(asset)+';\n'+'\n'.join(open(R+'/'+f,encoding='utf8').read() for f in ['core.js','ui.js','cashier.js','tables.js','views.js','print.js','settings.js','ops.js','sync.js','tour.js','dual.js','platform.js','original.js','app.js'] if os.path.exists(R+'/'+f))
html=f'''<!doctype html>
<html lang="en" data-theme="vision" data-mode="dark" data-layout="standard" data-hand="right">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no">
<title>Counter POS</title>
<link rel="icon" href="{asset['logo']}">
<style>{fonts}
{css}</style>
</head>
<body>
{body}
<script>
{js}
</script>
</body>
</html>'''
out=os.path.dirname(S)+'/pos-app/app/index.html'; os.makedirs(os.path.dirname(out),exist_ok=True); open(out,'w',encoding='utf8').write(html)
print('built',len(html)//1024,'KB')
