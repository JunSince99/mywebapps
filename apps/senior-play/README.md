# 어르신 놀이

어르신이 태블릿에서 맞는 그림을 만지기만 하면 되는 인지활동 놀이 23가지. 이름이나 기록은 저장하지 않고, 설정(난이도, 소리)만 기기의 `localStorage`(`senior-play.v1`)에 둡니다.

| 파일 (`src/`) | 내용 |
| --- | --- |
| `content.js`, `words.js`, `pairs.js` | 묶음, 놀이 23개와 문제 |
| `engine.js` | 문제 내기, 난이도, 도움, 뒤로 가기, 설정 |
| `boards.js` | 판에서 하는 놀이 (사진 퍼즐, 모양 끼우기, 길 찾기 등) |
| `reward.js`, `flowers.js` | 정답 연출과 꽃밭 |
| `thumbs.js` | 첫 화면 썸네일 |
| `pics.js`, `art/`, `snds.js`, `sound.js` | 사진, 녹음한 소리, 음성 안내 |
| `credits.js` | 사진과 소리의 출처. 이용 조건이므로 앱 안의 '사진·소리 출처' 화면에서 빼지 않습니다 |

- 사진을 더할 때는 `credits.js`에도 출처를 더합니다.
- 첫 방문 때 모든 파일을 저장해 인터넷 없이도 됩니다. 새 버전은 뒤에서 받아 두었다가 화면을 껐다 켤 때 바뀝니다.

## Voices

Speech is pre-recorded: `src/voices.js` maps each phrase to a pack in `src/voice/<f5|m5>/<activity>.js` (base64 mp3, 24 kHz mono).
Made with Supertonic 3 (Supertone Inc., OpenRAIL-M) through sherpa-onnx. A phrase that has no recording is read by the device's own Korean voice,
so new questions still talk, only in the other voice, until the recordings are regenerated.
In spoken text, U+2005 marks a place where two recordings are joined; it is shown as a normal space.
The service worker saves voice packs when they are first used, in a cache of its own.
