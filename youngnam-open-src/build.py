import re,sys
src=open('src/index.html').read()
def inl(m):
    return '<script>\n'+open('src/'+m.group(1)).read().replace('</script','<\\/script')+'</script>'
out=re.sub(r'<script src="([a-z]+\.js)"></script>',inl,src)
open('dist/index.html','w').write(out)
# 로컬 Firebase 시험용: SDK를 같은 폴더에서 먼저 불러온다
fb=lambda s:s.replace('<script>\n/* 접속','<script src="../test/firebase-app-compat.js"></script><script src="../test/firebase-database-compat.js"></script>\n<script>\n/* 접속',1)
open('dist/fb.html','w').write(fb(out))
print(len(out))

# 같은 게임을 다른 이름으로 하나 더 낸다. 영남 오픈 파일에서 이름, 주소, 자료가 쌓이는 자리, 폰에 기억하는 자리만 바꾼다.
# 자료는 Firebase 규칙을 더 고치지 않아도 되도록 youngnam-open 아래에 따로 둔다(영남 오픈과 섞이지 않는다).
SITES={
 'semt':{'file':'semt-open.html','swap':[
   ("FB_ROOT='youngnam-open'","FB_ROOT='youngnam-open/semt-open'"),
   ('wolchon-','semt-'),
   ('youngnam-open.html','semt-open.html'),('youngnam-open.png','semt-open.png'),('youngnam-icon.png','semt-icon.png'),
   ('영남테니스클럽','S.E.M.T 테니스클럽'),('영남 오픈','S.E.M.T OPEN'),
   ("'월촌 테니스장'","'S.E.M.T'"),("'SINCE 1993'","'TENNIS CLUB'"),
 ]},
}
for k,S in SITES.items():
    t=out
    for a,b in S['swap']:
        assert a in t,(k,'바꿀 글이 없다',a)
        t=t.replace(a,b)
    left=[w for w in('영남','월촌','wolchon','youngnam-icon','youngnam-open.')if w in t]
    assert not left and t.count('youngnam')==2,(k,'영남 오픈 것이 남았다',left,t.count('youngnam')) # 남는 둘: 자료 자리와 규칙 안내 글
    open('dist/'+S['file'],'w').write(t)
    open('dist/'+S['file'].replace('.html','-fb.html'),'w').write(fb(t))
    print(k,len(t))
