"""Verifica margens da prancha e impede sobreposição entre peças."""
def validate(view):
    occupied = []
    for name, part in view['parts'].items():
        x, y, w, h = part['rect']
        if min(x, y, w, h) <= 0:
            raise ValueError(name)
        for other, a, b, width, height in occupied:
            if x < a + width and a < x + w and y < b + height and b < y + h:
                raise ValueError((name, other))
        occupied.append((name, x, y, w, h))
