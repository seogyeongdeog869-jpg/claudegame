# 모든 js를 index.html에 인라인해서 단일 파일 lastdays.html 생성
import re, pathlib
root = pathlib.Path(__file__).parent
html = (root / 'index.html').read_text(encoding='utf-8')
def inline(m):
    src = (root / m.group(1)).read_text(encoding='utf-8').replace('</script', '<\\/script')
    return '<script>\n/* ' + m.group(1) + ' */\n' + src + '\n</script>'
out = re.sub(r'<script src="([^"]+)"></script>', inline, html)
assert 'src="js/' not in out
(root / 'lastdays.html').write_text(out, encoding='utf-8')
print('lastdays.html', len(out.encode()) // 1024, 'KB')
