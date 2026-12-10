@echo off
cd /d "%~dp0"
echo Abrindo em http://localhost:5174  (feche esta janela para parar)
start "" http://localhost:5174
python -m http.server 5174 --bind ::
