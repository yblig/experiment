set -e
cd "$(dirname "$0")"
node genassets.mjs
npx esbuild src/main.js --bundle --minify --format=iife --outfile=game.js --log-level=warning
python3 - <<'P'
import os
t=open('src/index.tpl.html').read();j=open('game.js').read().replace('</script','<\\/script')
o='../web' if os.path.isdir('../web') else 'dist';os.makedirs(o,exist_ok=True);open(o+'/index.html','w').write(t.replace('/*GAME*/',j));print(o,len(t+j)/1e6,'MB')
P
