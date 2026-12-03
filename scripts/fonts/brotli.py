# Thay thế module brotli bằng zlib của Node (Node có sẵn Brotli) — chỉ dùng cho fontTools đọc / ghi WOFF2.
import subprocess, os, tempfile
def _run(mode, data, quality=11):
    with tempfile.NamedTemporaryFile(delete=False) as fi: fi.write(data); src=fi.name
    dst=src+'.out'
    js=("const z=require('zlib'),fs=require('fs');const b=fs.readFileSync(process.argv[1]);"
        "const o=process.argv[3]==='c'?z.brotliCompressSync(b,{params:{[z.constants.BROTLI_PARAM_QUALITY]:%d,[z.constants.BROTLI_PARAM_MODE]:z.constants.BROTLI_MODE_FONT}}):z.brotliDecompressSync(b);fs.writeFileSync(process.argv[2],o);" % quality)
    subprocess.run(['node','-e',js,src,dst,mode],check=True)
    out=open(dst,'rb').read(); os.remove(src); os.remove(dst); return out
def compress(data, mode=0, quality=11, lgwin=22, lgblock=0): return _run('c', bytes(data), quality)
def decompress(data): return _run('d', bytes(data))
MODE_FONT=2
error=Exception
