import sys
import os

INTERP = "/var/www/u3511804/data/www/glianets-flowers.ru/flaskenv/bin/python"

if sys.executable != INTERP:
    os.execl(INTERP, INTERP, *sys.argv)

sys.path.append(os.getcwd())

from app import app as application