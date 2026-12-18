"""Check each CSV field against pdftotext -layout output of the cited NRC article."""
import csv
from decimal import Decimal
from pathlib import Path
import re
import sys


def extract(text):
    # Table 1 has two columns of plates. A2 is right of A1 in this edition.
    table1 = text.split('Plate Information: 1.8 m')[1].split('Plate Information: 1.2 m')[0]
    dates = {}
    for plate, y, m, d, time, phase in re.findall(
            r'\b([A-Z]?\d+)\s+(19\d\d)\s+(\d\d)\s+(\d\d)\s+(\d+\.\d+)\s+(0\.\d+)', table1):
        if plate in dates:
            raise ValueError('Repeated plate in Table 1')
        dates[plate] = (f'{y}-{m}-{d}', Decimal(time), Decimal(phase))
    appendix = text.split('Table A2')[1].split('\f')[0]
    for row in appendix.replace('−', '-').splitlines():
        fields = row.split()
        if len(fields) != 11 or not re.fullmatch(r'[A-Z]?\d+', fields[0]):
            continue
        plate, time, phase, hydrogen, helium, _ = fields[5:]
        date, t, p = dates[plate]
        if plate != fields[0] or Decimal(time) != t or Decimal(phase) != p:
            raise ValueError('Inconsistent tables for plate ' + plate)
        yield [plate, date, time, format(p, '.3f'), helium, hydrogen]


if __name__ == '__main__':
    observed = list(extract(Path(sys.argv[1]).read_text(encoding='utf-8')))
    with (Path(__file__).resolve().parents[1] / 'web/plates.csv').open(encoding='utf-8') as f:
        saved = list(csv.reader(f))[1:]
    if not observed or observed != saved:
        for raw, local in zip(observed, saved):
            if raw != local:
                print('Paper', raw, 'CSV', local)
        raise SystemExit(f'Check failed. Found {len(observed)} rows in article and {len(saved)} in CSV.')
    print(f'Checked all six fields for {len(observed)} plates against Tables 1 and A2.')
