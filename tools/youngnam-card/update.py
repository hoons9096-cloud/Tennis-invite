#!/usr/bin/env python3
"""영남 오픈, S.E.M.T OPEN 카톡 카드 자동 갱신.

게임마다 대회 설정(Firebase, 누구나 읽을 수 있는 자리)을 읽어, 대회가 진행 중이면
그 게임 페이지의 미리보기 제목·설명·그림을 대회 이름으로 바꾸고,
대회가 없거나 끝났으면 기본 카드로 되돌린다. 바뀐 것이 없으면 아무 파일도 건드리지 않는다.
GitHub Actions(.github/workflows/youngnam-card.yml)가 15분마다 돌린다.

시험: CUP_JSON='{"id":"c1","name":"신년맞이 대회","start":0,"end":9999999999999}' python3 update.py
      (CARD_SITE=semt 를 함께 주면 그 값이 S.E.M.T OPEN 에 쓰인다. 다른 게임은 실제 설정을 읽는다)
"""
import html, json, os, re, sys, time, urllib.request, zlib
from datetime import datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get('CARD_ROOT') or os.path.abspath(os.path.join(HERE, '..', '..'))
DB = 'https://tennis-score-a3654-default-rtdb.asia-southeast1.firebasedatabase.app/'
SITE = 'https://hoons9096-cloud.github.io/Tennis-invite/'
# 게임마다: 페이지 파일, 대회 카드 그림, 카드 바탕 그림, 대회 설정이 있는 자리, 게임 이름, 기본 카드
GAMES = [
    {'key': 'youngnam', 'page': 'youngnam-open.html', 'cup_png': 'youngnam-cup.png', 'base': 'base.png',
     'db': 'youngnam-open/cup.json', 'title': '영남 오픈',
     'default': {
         'og:title': '영남 오픈 · 온라인 테니스 대전',
         'og:description': '방을 만들고 골라 들어가 한 판. 관전, 채팅, 랭킹, 대회까지 폰으로 즐기는 영남테니스클럽 게임입니다.',
         'og:image': SITE + 'youngnam-open.png'}},
    {'key': 'semt', 'page': 'semt-open.html', 'cup_png': 'semt-cup.png', 'base': 'base-semt.png',
     'db': 'youngnam-open/semt-open/cup.json', 'title': 'S.E.M.T OPEN',
     'default': {
         'og:title': 'S.E.M.T OPEN · 온라인 테니스 대전',
         'og:description': '방을 만들고 골라 들어가 한 판. 관전, 채팅, 랭킹, 대회까지 폰으로 즐기는 S.E.M.T 테니스클럽 게임입니다.',
         'og:image': SITE + 'semt-open.png'}},
]
KST = timezone(timedelta(hours=9))


def read_cup(G):
    """진행 중인 대회를 돌려준다. 없으면 None. 읽지 못하면 예외."""
    raw = os.environ.get('CUP_JSON') if G['key'] == (os.environ.get('CARD_SITE') or 'youngnam') else None
    if raw is None:
        with urllib.request.urlopen(DB + G['db'], timeout=20) as r:
            raw = r.read().decode('utf-8')
    c = json.loads(raw)
    if not isinstance(c, dict):
        return None
    try:
        start, end = float(c.get('start')), float(c.get('end'))
    except (TypeError, ValueError):
        return None
    name = re.sub(r'\s+', ' ', str(c.get('name') or '')).strip()[:14]
    cid = re.sub(r'[^A-Za-z0-9_-]', '', str(c.get('id') or ''))[:24]
    now = time.time() * 1000
    if not name or not cid or not (start <= now < end) or end > 41e11:
        return None
    return {'id': cid, 'name': name, 'end': end}


def wanted(G, cup):
    if not cup:
        return dict(G['default'])
    d = datetime.fromtimestamp(cup['end'] / 1000, KST)
    until = f'{d.month}월 {d.day}일 {d.hour:02d}:{d.minute:02d}'
    return {
        'og:title': f"{cup['name']} · {G['title']}",
        'og:description': f'대회 진행 중입니다. {until}까지 순위를 겨룹니다. 방을 만들고 골라 들어가 한 판 붙어요.',
        # 대회나 이름이 바뀌면 그림 주소도 달라져야 카톡이 새 그림을 읽는다
        'og:image': f"{SITE}{G['cup_png']}?v={cup['id']}-{zlib.crc32(cup['name'].encode('utf-8')) & 0xffff:x}",
    }


def set_meta(page, prop, value):
    pat = re.compile(r'(<meta property="' + re.escape(prop) + r'" content=")[^"]*(")')
    if not pat.search(page):
        raise SystemExit(f'{prop} 태그를 찾지 못했습니다. 페이지를 고치지 않습니다.')
    return pat.sub(lambda m: m.group(1) + html.escape(value, quote=True) + m.group(2), page, count=1)


def draw_card(G, name):
    from PIL import Image, ImageDraw, ImageFont  # 그림이 필요할 때만 쓴다
    ttf = os.path.join(HERE, 'DoHyeon-Regular.ttf')
    im = Image.open(os.path.join(HERE, G['base'])).convert('RGB')
    d = ImageDraw.Draw(im)
    w = im.width
    size = 150
    font = ImageFont.truetype(ttf, size)
    # 이 글꼴에 없는 글자(이모지, 드문 글자)는 네모로 찍히므로 그림에서는 뺀다. 제목 글에는 그대로 남는다
    blank = bytes(font.getmask('\uffff'))
    shown = ''.join(ch for ch in name if ch == ' ' or bytes(font.getmask(ch)) != blank)
    name = re.sub(r'\s+', ' ', shown).strip() or '대회'
    tw = d.textlength(name, font=font)
    if tw > 600:  # 카톡이 가운데만 정사각형으로 잘라도 읽히게 600px 안에 맞춘다
        size = max(40, int(size * 600 / tw))
        font = ImageFont.truetype(ttf, size)
    d.text((w / 2, 118), name, font=font, anchor='mm', fill='#ffffff', stroke_width=round(size * .085), stroke_fill='#2b1611')
    sub = G['title'] + '에서 대회 진행 중'
    f2 = ImageFont.truetype(ttf, 38)
    sw = d.textlength(sub, font=f2) + 56
    d.rounded_rectangle((w / 2 - sw / 2, 196, w / 2 + sw / 2, 254), radius=18, fill='#dff02a')
    d.text((w / 2, 225), sub, font=f2, anchor='mm', fill='#2b1611')
    im.save(os.path.join(ROOT, G['cup_png']), optimize=True)


def update(G):
    page_path, cup_png = os.path.join(ROOT, G['page']), os.path.join(ROOT, G['cup_png'])
    if not os.path.exists(page_path):
        print(G['title'], '페이지가 없어 건너뜁니다')
        return
    try:
        cup = read_cup(G)
    except Exception as e:  # 잠깐 못 읽은 것으로 카드를 되돌리지 않는다
        print(G['title'], '대회 설정을 읽지 못해 이번에는 건너뜁니다:', type(e).__name__)
        return
    page = open(page_path, encoding='utf-8').read()
    new = page
    for prop, value in wanted(G, cup).items():
        new = set_meta(new, prop, value)
    state = f"{cup['name']} ({cup['id']})" if cup else '기본 카드'
    if new == page and (not cup or os.path.exists(cup_png)):
        print(G['title'], '바뀐 것 없음:', state)
        return
    if cup:
        draw_card(G, cup['name'])
    if new != page:
        with open(page_path, 'w', encoding='utf-8') as f:
            f.write(new)
    print(G['title'], '카드를 바꿨습니다:', state)


def main():
    for G in GAMES:
        update(G)
    return 0


if __name__ == '__main__':
    sys.exit(main())
