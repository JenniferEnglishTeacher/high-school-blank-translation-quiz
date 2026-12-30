# 懸浮查單字（捷進 GEPT 初級、AWL）

- `word-pop/word-pop.js`：懸浮小卡；`word-pop/gept-uNN.js`、`awl-N.js`…：每頁句子的單字解釋（由 `build.py` 產生，不要手改）。
- 改解釋：編輯 `meanings.txt`（`字|顯示的字|詞性|中文|English`，優先使用）、`senses.txt`（一字多義的其他意思）、`override.txt`（只改某一句：`頁:句子編號:字|顯示的字|詞性|中文|English`），再執行 `python3 build.py`，並把頁面裡 `word-pop.js?v=` 的版本號往上加。
- 需要 `pip install spacy` 和 `en_core_web_sm`。最後一行應該是 `no meaning: 0`。
