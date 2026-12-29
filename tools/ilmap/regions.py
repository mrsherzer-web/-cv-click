"""The regions of the Israel map (game metres: x east, z south). Inside a region every street, path and building of the
source data is kept at 1:1; between the regions only the main roads and what stands beside them.

tier A = the two places the chapter is about (full dressing), tier B = real streets and footprints with simpler dressing.
"""
REGIONS = {
    'katzir':  {'box': (7000.0, -13000.0, 12500.0, -8000.0),  'tier': 'A', 'he': 'קציר וואדי עארה',       'en': 'Katzir and Wadi Ara'},
    'iron':    {'box': (3300.0, -11400.0, 7000.0, -6000.0),   'tier': 'B', 'he': 'מחלף עירון, ברקאי וחריש', 'en': 'Iron interchange, Barkai and Harish'},
    'hadera':  {'box': (-10800.0, -8600.0, -3400.0, -1000.0), 'tier': 'A', 'he': 'חדרה',                   'en': 'Hadera'},
    'pardes':  {'box': (-5600.0, -11200.0, -400.0, -6800.0),  'tier': 'B', 'he': 'פרדס חנה־כרכור',         'en': 'Pardes Hanna-Karkur'},
    'magal':   {'box': (2400.0, -100.0, 4700.0, 2100.0),      'tier': 'B', 'he': 'קיבוץ מגל',              'en': 'Kibbutz Magal'},
    'tlv':     {'box': (-22600.0, 31400.0, -18400.0, 37000.0), 'tier': 'B', 'he': 'תל אביב',                'en': 'Tel Aviv'},
    'airport': {'box': (-12800.0, 40800.0, -8300.0, 45200.0), 'tier': 'B', 'he': 'נמל התעופה בן גוריון',   'en': 'Ben Gurion airport'},
    'haifa':   {'box': (-4000.0, -49000.0, 4600.0, -42200.0), 'tier': 'B', 'he': 'חיפה, הנמל והכרמל',      'en': 'Haifa, the port and the Carmel'},        # chapter 9
    'olga':    {'box': (-12400.0, -9600.0, -10800.0, -1000.0), 'tier': 'A', 'he': 'גבעת אולגה וחוף חדרה',  'en': "Giv'at Olga and the shore of Hadera"},   # the west of Hadera, down to the sea
}

def region_of(x, z):
    for k, r in REGIONS.items():
        b = r['box']
        if b[0] <= x <= b[2] and b[1] <= z <= b[3]: return k
    return None
