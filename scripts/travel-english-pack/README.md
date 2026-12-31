# Travel English pack

Builds one lesson pack from one content file: man/woman MP3s, sentence-by-sentence web page, dashboard card, teaching docx, quiz docx, offline HTML.

```
sh setup.sh                               # once per machine: voices and speech recognition, into /tmp/tts
# write topics/SLUG/content.py (copy topics/new-year/content.py and replace everything)
python3 common.py SLUG                    # checks the content
python3 audio.py SLUG                     # MP3s into assets/SLUG, timing.json into the topic folder (about 35 s per conversation)
python3 check_audio.py SLUG               # listens to every sentence, prints differences
python3 web.py SLUG --pack DIR            # page, data, dashboard card, offline HTML
python3 docs.py SLUG --pack DIR           # two docx files
cp -r ../../assets/SLUG DIR/audio
```

`audio.py` and `check_audio.py` take conversation numbers (`audio.py SLUG 2 3`) to redo only those. After any change to the audio or data, raise `version` in `META` and run `web.py` again.

## content.py

`META`: `slug`, `page` (travel-SLUG), `prefix` (file names), `var` and `storage` (must be unique on the site), `titleEn`, `subtitleEn`, `titleZh`, `docZh`, `icon`, `version`, `search` (dashboard search words), `cardZh`, `say` (list of name -> spelling for the voice).

`U` is a list of conversations: `en`, `zh`, `setting`, `settingZh`, `names` (man, woman), `voices` (man, woman), then

- `d`: turns `("W" or "M", English, Chinese)`. A blank is `[answer|hint]`, for example `[exit|n. 出口]` or `[next to|連音, 2 words 在…旁邊]`. Use full-width （） inside hints. The word count after 連音 is checked.
- `v`: vocabulary `(word, part of speech, Chinese, English definition, example, Chinese example)`
- `q`: questions `(question, [4 options], "A".."D", Chinese explanation)`
- `notes`, `talk`: lists of `(English, Chinese)`

### Listening tests and word look-up (see topics/story-listening)

- A unit may have `label` (tab name), `file` (MP3 name) and `cast`, a list of `(code, name, voice)` for two women, two men or more speakers; the turns in `d` then use those codes.
- When every question has a fifth item, its type (主旨, 情節, 細節, 因果), the questions and choices are recorded too (`..._Questions.mp3`, 5 seconds to answer) and get a play button on the page.
- `topics/SLUG/glossary.txt` turns on word look-up (hover or tap: sound, KK, easy English, 中文). `web.py` stops and lists every word that has no line. KK comes from `kk.py`.
- Page wording (`series`, `badge`, `mcqTitle` …) can be set in `META`; the defaults are in `common.py`.

Man voices: am_michael, am_puck, am_fenrir, bm_george (British). Woman voices: af_heart, af_bella, af_sarah, bf_emma (British).

For existing recordings by real speakers, sentence times must be found by alignment instead; toeic-phone-usa was done that way.
