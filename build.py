from pathlib import Path

import re
root=Path(__file__).resolve().parent
d=root/'docs'
html=(d/'index.html').read_text('utf8')
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+(d/'style.css').read_text('utf8')+'</style>')
html=html.replace('<link rel="stylesheet" href="home.css">','<style>'+(d/'home.css').read_text('utf8')+'</style>')
scripts=re.findall(r'<script defer src="(.*?)"></script>',html)
html=re.sub(r'<script defer src="(.*?)"></script>', '',html)
html=html.replace('</body>','<script>'+ '\n'.join((d/i).read_text('utf8') for i in scripts)+'</script></body>')
(root/'GeoDuel.html').write_text(html,encoding='utf8')
assert 'Япония' in html and 'function start()' in html
