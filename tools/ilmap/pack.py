"""The binary pack the game reads: [uint32 length of the header][the header as UTF-8 JSON, padded to 8 bytes][the arrays].

header = { ...meta, 'arrays': { name: [dtype, offset from the start of the data, element count] } }
dtypes: f32 u32 i32 u16 i16 u8 i8. Every array starts on an 8-byte boundary, so the game can view it in place.
"""
import json, struct
import numpy as np
DT = {'f32': np.float32, 'u32': np.uint32, 'i32': np.int32, 'u16': np.uint16, 'i16': np.int16, 'u8': np.uint8, 'i8': np.int8}

def write(path, meta, arrays):
    blobs = []; table = {}; off = 0
    for name, (dt, a) in arrays.items():
        b = np.ascontiguousarray(np.asarray(a, dtype=DT[dt])).tobytes(); pad = (-len(b)) % 8
        table[name] = [dt, off, len(b) // np.dtype(DT[dt]).itemsize]; blobs.append(b + b'\0' * pad); off += len(b) + pad
    head = json.dumps(dict(meta, arrays=table), ensure_ascii=False, separators=(',', ':')).encode('utf-8'); head += b' ' * ((-(len(head) + 4)) % 8)
    with open(path, 'wb') as f:
        f.write(struct.pack('<I', len(head))); f.write(head)
        for b in blobs: f.write(b)
    return 4 + len(head) + off

def read(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; meta = json.loads(b[4:4 + n].decode('utf-8')); base = 4 + n; out = {}
    for name, (dt, off, cnt) in meta['arrays'].items(): out[name] = np.frombuffer(b, dtype=DT[dt], count=cnt, offset=base + off)
    return meta, out
