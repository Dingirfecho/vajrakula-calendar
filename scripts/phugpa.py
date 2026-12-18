"""Traditional day-start mansion. Janson, Tibetan Calendar Mathematics §§7,10."""
from fractions import Fraction as F
from math import floor
from functools import lru_cache

EPOCH = 2446914 + F(135, 707)  # E1987
STEP = F(11135, 11312)
WEEK = 'water fire water wind earth earth fire'.split()  # Monday first
NAMES = ('tha skar|bra nye|smin drug|snar ma|mgo|lag|nabs so|rgyal|skag|'
         'mchu|gre|dbo|me bzhi|nag pa|sa ri|sa ga|lha mtshams|snron|snrubs|'
         'chu stod|chu smad|gro bzhin|mon gre|mon gru|khrums stod|khrums smad|nam gru').split('|')
ELEMENTS = ('wind fire fire earth wind water wind fire water fire fire wind wind '
            'wind wind fire earth earth water water earth earth water earth fire water water').split()


def correction(turns, table):
    """Interpolate the first quadrant and reflect over the full period."""
    q = len(table) - 1
    half, x = divmod(turns * 4 * q, 2 * q)
    x = min(x, 2 * q - x)
    i = min(floor(x), q - 1)
    value = table[i] + (x - i) * (table[i + 1] - table[i])
    return -value if half % 2 else value


@lru_cache(None)
def end_of_day(k):
    month, offset = divmod(k - 1, 30)
    day = offset + 1
    mean = EPOCH + k * STEP
    sun = k * F(13, 4824)
    anomaly = F(38, 49) + month * F(253, 3528) + F(day, 28)
    lunar = correction(anomaly, (0, 5, 10, 15, 19, 22, 24, 25))
    solar = correction(sun - F(1, 4), (0, 6, 10, 11))
    return mean + (lunar - solar) / 60, 27 * (sun + F(day, 30)) - solar / 60


def reading(date):
    jd = date.toordinal() + 1721425
    # First lunar day ending on or after this dawn. This skips omitted
    # dates and keeps the elapsed time distinct on both days of a repeat.
    k = floor((jd - EPOCH) / STEP) - 1
    while end_of_day(k)[0] < jd:
        k += 1
    end, longitude = end_of_day(k)
    mansion = floor(longitude - (end - jd)) % 27
    return (k - 1) % 30 + 1, NAMES[mansion], [WEEK[date.weekday()], ELEMENTS[mansion]]
