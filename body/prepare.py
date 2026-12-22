"""Compatibilidade com python body/prepare.py site. A arte vem de draw.cjs."""
import json
import subprocess
from pathlib import Path
from cuts import validate

def main():
    dest = Path(__file__).resolve().parent
    subprocess.run(['node', str(dest / 'draw.cjs')], check=True)
    rigs = json.loads((dest / 'rigs.js').read_text().split('=', 1)[1].strip().rstrip(';'))
    for rig in rigs['rigs'].values():
        for view in rig['views'].values():
            validate(view)

if __name__ == '__main__':
    main()
