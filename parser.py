"""Сборка локальной базы из таблиц Википедии. Номера столбцов начинаются с нуля."""
import argparse
import json
import re
from lxml import html
from download import ROOT, PAGES, domain, fetch

# Признаки ожидаемых заголовков. При смене структуры нужна ручная проверка.
HEADERS = {
    'area':'Inland water', 'pop':'Population', 'gdp':'United Nations(2024)',
    'life':'Female', 'jobs':'WB(2024)', 'infl':'Country|2024', 'isles':'islands',
    'steel':'Country/Region|2025', 'cars':'Vehicles per 1,000 people', 'net':'Rate|Year',
    'forest':'%forest', 'sport':'Combined total', 'oil':'EIA', 'tea':'Tea consumption',
    'wheat':'Country|2022', 'potato':'Country|2022', 'rice':'Rice production',
    'gas':'Production2025', 'power':'Hydro|Wind|Solar', 'coal':'Country|2024',
    'trade':'Exports|Year', 'imports':'CIA|WB', 'rail':'Length (km)', 'coast':'(WRI)|(CIA)',
    'hdi':'HDI (2025)', 'milk':'Milk production', 'planes':'Количество|Год',
    'zones':'поясов', 'coffee':'2014|2024'
}
YEARS = {'power':(11,'2025'), 'trade':(2,'2025'), 'milk':(2,'2022'),
         'planes':(3,'2013'), 'net':(2,'2026')}
ALIASES = {'DR Congo':'cd', 'Congo, Democratic Republic of the':'cd',
           'Czechia':'cz', 'Türkiye':'tr', 'Côte d’Ivoire':'ci', "Côte d'Ivoire":'ci',
           'Great Britain':'gb', 'United States of America':'us', 'Republic of Korea':'kr',
           'Турция':'tr','Соединённые Штаты Америки':'us','США':'us',
           'Демократическая Республика Конго':'cd', 'ДР Конго':'cd', 'Республика Корея':'kr', 'КНДР':'kp', 'ОАЭ':'ae'}

def records(filename):
    for line in (ROOT/filename).read_text('utf-8-sig').splitlines():
        if line and not line.startswith('#'):
            yield line.split('|')

def table_rows(key, markup):
    tables = html.fromstring(markup).xpath('//table[contains(@class,"wikitable")]')
    index = int(key in ('life','forest','oil','hdi'))
    if len(tables)<=index:
        raise ValueError(f'Нет ожидаемой таблицы {key}')
    table = tables[index]
    for el in table.xpath('.//style|.//script|.//sup|.//*[contains(@class,"sortkey") or '
                          'contains(translate(@style," ",""),"display:none")]'):
        el.drop_tree()
    rows, spans = [], {}
    for tr in table.xpath('./tr|./tbody/tr|./thead/tr'):
        row = []
        cells = iter(tr.xpath('./td|./th'))
        while True:
            i = len(row)
            if i in spans:
                text,end = spans[i]
                row.append(text)
                if len(rows)==end:
                    del spans[i]
                continue
            cell = next(cells,None)
            if cell is None:
                break
            text = ' '.join(cell.text_content().split())
            size = int(cell.get('rowspan','1'))
            for _ in range(int(cell.get('colspan','1'))):
                if size>1:
                    spans[len(row)] = text,len(rows)+size-1
                row.append(text)
        rows.append(row)
    if HEADERS[key] not in '|'.join(sum(rows[:2], [])):
        raise ValueError(f'Проверьте заголовок таблицы {key}')
    if key=='power' and rows[1][7:12]!=['Wind','Solar','Bio.','Other','Year']:
        raise ValueError('Изменились столбцы выработки электроэнергии')
    if key=='life' and any(rows[1][i]!='at birth' for i in (1,8,12)):
        raise ValueError('Изменились столбцы продолжительности жизни')
    return rows

def number(key, text):
    value = text.strip().replace('−','-').removesuffix('%').strip()
    if key=='area':
        value = value.split(' (')[0]
    if key=='tea':
        value = value.split(' kg')[0]
    if domain(key).startswith('ru.'):
        value = value.replace(' ','').replace(',','.')
    elif re.fullmatch(r'-?\d{1,3}(,\d{3})+(\.\d+)?', value):
        value = value.replace(',','')
    if re.fullmatch(r'-?\d+(\.\d+)?',value):
        return float(value) if '.' in value else int(value)

def extract(key, rows, col, names):
    country_col = {'area':1, 'rice':1, 'planes':1, 'tea':1, 'hdi':2}.get(key,0)
    data = {}
    for row in rows:
        if len(row)<=max(col,country_col):
            continue
        if key in YEARS:
            idx,year = YEARS[key]
            if len(row)<=idx or row[idx]!=year:
                continue
        name = re.sub(r'\[.*?\]|\(OPEC\+?\)|\*','',row[country_col]).strip()
        code = names.get(name)
        value = number(key, row[col])
        if code and value is not None:
            if code in data and data[code]!=value:
                raise ValueError(f'Повтор в таблице {key}: {name}')
            data[code] = value
    return data

def build(refresh=False):
    countries, names = {}, {}
    for code,en,ru,photo,scene in records('countries.txt'):
        countries[code] = dict(code=code,name=ru,photo=photo,scene=scene)
        names[en] = names[ru] = code
    names.update({k:v for k,v in ALIASES.items() if v in countries})
    pages = {k:fetch(k,refresh) for k in PAGES}
    tables = {k:table_rows(k,p['text']) for k,p in pages.items()}
    urls = {k:f"https://{domain(k)}/w/index.php?oldid={p['revid']}" for k,p in pages.items()}
    metrics = {}
    sources = ['# Источники GeoDuel 1.0','',
        'Авторы Википедии, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). '
        'Ссылки ведут на использованные редакции статей с историей правок. '
        'Выбраны отдельные страны и столбцы, названия переведены, числа нормализованы. '
        'Сводная база распространяется на тех же условиях. Пустые ячейки не заменялись нулями.',
        '', 'Показатель | Стран | Единицы | Описание | Источник',
        '---|---:|---|---|---']
    for k,category,page,col,label,unit,detail,question,tags in records('catalog.txt'):
        if k=='density':
            data = {code:round(c['pop']/c['area'],2) for code,c in countries.items()}
        else:
            data = extract(page,tables[page],int(col),names)
        if len(set(data.values()))<3 or len(data)<15 or (k in ('pop','area') and len(data)!=len(countries)):
            raise ValueError(f'{k}: {len(data)}, пропущены {set(countries)-set(data)}')
        if any((k=='hdi' and v>1) or (v<0 and k!='infl') or (unit=='%' and k!='infl' and v>100) for v in data.values()):
            raise ValueError(f'Недопустимый диапазон {k}')
        for code,value in data.items():
            countries[code][k]=value
        icon = k if k in ('area','pop','water','density','life') else {
            'География':'area','Население':'life','Экономика':'gdp','Промышленность':'factory',
            'Спорт':'medal','Сельское хозяйство':'leaf','Транспорт и связь':'road',
            'Необычное':'star'}[category]
        metrics[k] = dict(label=label,category=category,icon=icon,unit=unit,detail=detail,
                          question=question,tags=tags,source=urls[page],count=len(data))
        link = f"[{pages[page]['title']}]({urls[page]})"
        if k=='density':
            link += f" и [площадь]({urls['area']})"
        sources.append(f'{label} | {len(data)} | {unit} | {detail} | {link}')
        print(k,len(data),min(data.values()),max(data.values()))
    def js(obj):
        return json.dumps(obj,ensure_ascii=False,allow_nan=False).replace('<',r'\u003c')
    script = f'const metrics={js(metrics)}\nconst countries={js(list(countries.values()))}\n'
    (ROOT/'docs'/'data.js').write_text(script,'utf8')
    (ROOT/'SOURCES.md').write_text('\n'.join(sources)+'\n','utf8')

if __name__=='__main__':
    args = argparse.ArgumentParser()
    args.add_argument('--refresh',action='store_true',help='Заново скачать все таблицы')
    build(args.parse_args().refresh)
