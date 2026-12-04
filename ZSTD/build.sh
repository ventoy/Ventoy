#!/bin/bash

if [ -f ./zstd-1.6.0.tar.gz ]; then
    echo "use local src"
else
    echo "download zstd src .."
    curl https://github.com/meta/zstd/releases/download/v1.6.0/zstd-1.6.0.tar.gz -o zstd-1.6.0.tar.gz
fi

CURDIR=$PWD
rm -f ./zstdcat64 ./zstdcataa64

[ -d zstd-1.6.0 ] && rm -rf ./zstd-1.6.0
tar xf zstd-1.6.0.tar.gz
cd zstd-1.6.0/build/single_file_libs
python3 combine.py -r ../../lib -x legacy/zstd_legacy.h -o zstddeclib.c zstddeclib-in.c
cp $CURDIR/mini_zstdcat.c examples/
cd examples/



echo "build x64 ..."
gcc -specs "/usr/local/musl/lib/musl-gcc.specs" -std=c99 -static -Os -D_FILE_OFFSET_BITS=64  mini_zstdcat.c -o $CURDIR/zstdcat64
strip --strip-all $CURDIR/zstdcat64


echo "build arm64 ..."
/opt/aarch64--uclibc--stable-2020.08-1/bin/aarch64-buildroot-linux-uclibc-gcc -std=c99 -static -Os -D_FILE_OFFSET_BITS=64  mini_zstdcat.c -o $CURDIR/zstdcataa64
/opt/aarch64--uclibc--stable-2020.08-1/bin/aarch64-buildroot-linux-uclibc-strip --strip-all $CURDIR/zstdcataa64


cd $CURDIR

if [ -f ./zstdcat64 -a -f ./zstdcataa64 ]; then
    echo "============= success =========="
else
    echo "============= failed =========="
fi

[ -d zstd-1.6.0 ] && rm -rf ./zstd-1.6.0
