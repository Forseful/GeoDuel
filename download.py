"""Получение текущих редакций таблиц Википедии. Локальный кэш нужен только для разработки."""
import json
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / '.work'
PREFIX = 'List_of_countries_by_'
PAGES = {
 'area':'List_of_countries_and_dependencies_by_area',
 'pop':'List_of_countries_and_dependencies_by_population_density',
 'gdp':PREFIX+'GDP_(nominal)',
 'life':PREFIX+'life_expectancy',
 'jobs':PREFIX+'unemployment_rate',
 'infl':PREFIX+'inflation_rate',
 'isles':PREFIX+'number_of_islands',
 'steel':PREFIX+'steel_production',
 'cars':'List_of_countries_and_territories_by_motor_vehicles_per_capita',
 'net':PREFIX+'number_of_Internet_users',
 'forest':PREFIX+'forest_area',
 'sport':'All-time_Olympic_Games_medal_table',
 'oil':PREFIX+'proven_oil_reserves',
 'tea':PREFIX+'tea_consumption_per_capita',
 'wheat':PREFIX+'wheat_production',
 'potato':PREFIX+'potato_production',
 'rice':PREFIX+'rice_production',
 'gas':PREFIX+'natural_gas_production',
 'power':PREFIX+'electricity_production',
 'coal':PREFIX+'coal_production',
 'trade':PREFIX+'exports',
 'imports':PREFIX+'imports',
 'rail':'List_of_countries_by_rail_transport_network_size',
 'coast':'List_of_countries_by_length_of_coastline',
 'hdi':'List_of_countries_by_Human_Development_Index',
 'milk':PREFIX+'milk_production',
 'planes':'Список_стран_по_количеству_аэропортов',
 'zones':'Список_часовых_поясов_по_странам',
 'coffee':'Список_стран_по_производству_кофе'
}

def domain(key):
    return 'en.wikipedia.org' if PAGES[key].isascii() else 'ru.wikipedia.org'

def fetch(key, refresh=False):
    CACHE.mkdir(exist_ok=True)
    file = CACHE / (key+'.json')
    if not refresh and file.exists():
        return json.loads(file.read_text('utf8'))
    url = 'https://'+domain(key)+'/w/api.php?' + urlencode(dict(
        action='parse', page=PAGES[key], prop='text|revid', redirects=1, format='json', formatversion=2))
    for delay in (1, 4, 10):
        time.sleep(delay)
        try:
            req = Request(url, headers={'User-Agent':'GeoDuel/1.0 (educational geography quiz; Python parser)'})
            with urlopen(req, timeout=30) as response:
                result = json.load(response)
            break
        except OSError:
            if delay==10:
                raise
    if 'parse' not in result:
        raise ValueError(result.get('error'))
    page=result['parse']
    file.write_text(json.dumps(page,ensure_ascii=False),encoding='utf8')
    return page

if __name__ == '__main__':
    for key in PAGES:
        try:
            print(key, fetch(key)['revid'],flush=True)
        except Exception as error:
            print(key,error,flush=True)
