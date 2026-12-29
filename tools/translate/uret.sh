#!/bin/sh
# Türkçe kaynak değişince: İngilizce kopyayı yeniden üret ve bütün dosyaları ayrıştırarak doğrula
cd "$(dirname "$0")" && node uret.mjs && node sinan.mjs
