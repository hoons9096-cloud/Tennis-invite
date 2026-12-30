import re,sys
src=open('src/index.html').read()
def inl(m):
    return '<script>\n'+open('src/'+m.group(1)).read().replace('</script','<\\/script')+'</script>'
out=re.sub(r'<script src="([a-z]+\.js)"></script>',inl,src)
open('dist/index.html','w').write(out)
# 로컬 Firebase 시험용: SDK를 같은 폴더에서 먼저 불러온다
open('dist/fb.html','w').write(out.replace('<script>\n/* 접속','<script src="../test/firebase-app-compat.js"></script><script src="../test/firebase-database-compat.js"></script>\n<script>\n/* 접속',1))
print(len(out))
