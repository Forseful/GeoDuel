"""Регрессионные проверки разбора таблиц и готовой базы, без обращения к сети."""
import json
import unittest
from parser import ROOT, number, extract, table_rows

class ParserTests(unittest.TestCase):
    def test_numbers(self):
        self.assertEqual(number('area', '17,098,246 (6,601,667)'),17098246)
        self.assertEqual(number('coffee', '3 387,7'),3387.7)
        self.assertEqual(number('infl', '−6.6%'),-6.6)
        self.assertEqual(number('tea', '3.16 kg (6.96 lb)'),3.16)
        self.assertEqual(number('oil','0'),0)
        for missing in ('', '—', '5–8', '1,2', '<10'):
            self.assertIsNone(number('steel',missing))

    def test_merged_cells(self):
        rows = table_rows('hdi','''<table class="wikitable"></table><table class="wikitable">
          <tr><th colspan="3">Страны</th><th>HDI (2025)</th><th>Growth</th></tr>
          <tr><td rowspan="2">1</td><td></td><td>Japan<sup>[1]</sup></td>
          <td rowspan="2">0.91</td><td>1.2%</td></tr>
          <tr><td></td><td>Italy</td><td>0.42%</td></tr></table>''')
        self.assertEqual(extract('hdi',rows,3,{'Japan':'jp','Italy':'it'}),{'jp':0.91,'it':0.91})

    def test_year(self):
        rows = [['Japan','8']+['']*9+['2025'], ['Italy','9']+['']*9+['2024']]
        self.assertEqual(extract('power',rows,1,{'Japan':'jp','Italy':'it'}),{'jp':8})

    def test_unexpected_columns(self):
        with self.assertRaises(ValueError):
            table_rows('steel','<table class="wikitable"><tr><th>2026</th></tr></table>')

    def test_database(self):
        lines=(ROOT/'docs'/'data.js').read_text('utf8').splitlines()
        metrics,countries=[json.loads(line.split('=',1)[1]) for line in lines]
        self.assertEqual(len(metrics),40)
        self.assertEqual(len(countries),150)
        for c in countries:
            self.assertEqual(c['density'],round(c['pop']/c['area'],2))
            if 'hdi' in c:
                self.assertTrue(0<=c['hdi']<=1)
            for k in ('solar','wind'):
                if k in c:
                    self.assertLessEqual(c[k],c['power'])
        self.assertEqual(len({m['source'] for m in metrics.values()}),29)

if __name__=='__main__':
    unittest.main()
