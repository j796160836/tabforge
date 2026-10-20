import { parseChordPro } from "@tabforge/core/chordpro";
import type { SongRecord } from "@tabforge/core/types";

const SOURCES = [
`{title: 海岸線練習曲}
{subtitle: 清晨版本}
{artist: 個人曲庫}
{composer: Johnny}
{key: C}
{original_key: C}
{x-male-key: C}
{x-female-key: F}
{tempo: 82}
{time: 4/4}
{capo: 0}
{x-app-id: sample-coastline}
{x-tags: 練習,民謠}

{start_of_verse: 主歌 1}
[C]晨光落在窗邊  [Em7]城市還沒醒來
[Am]我把昨天的旋律  [F]慢慢唱成海
[C]沿著安靜街道  [G]走過每個轉彎
[F]讓風記住答案  [G]再回到[C]岸
{end_of_verse}

{start_of_chorus: 副歌}
[F]如果遠方還有光  [G]我會迎著浪
[Em7]把沒說完的願望  [Am]寫進這一行
[Dm7]不用華麗的名字  [G7]只要你聽見
[C]這首歌
{end_of_chorus}`,
`{title: 夜車}
{artist: 個人曲庫}
{key: G}
{original_key: A}
{x-male-key: G}
{x-female-key: C}
{tempo: 72}
{time: 6/8}
{capo: 2}
{x-app-id: sample-night-train}
{x-tags: 抒情,待完成}

{start_of_verse: 主歌}
[G]末班車穿過雨  [D/F#]燈火留在玻璃
[Em7]沒有寄出的信  [Cadd9]還躺在口袋裡
{end_of_verse}

{start_of_chorus: 副歌}
[C]讓夜再慢一點  [D]讓故事有終點
[Bm7]等天亮以前  [Em7]再見你一面
{end_of_chorus}`,
`{title: 週末和弦練習}
{artist: 練習筆記}
{key: D}
{original_key: D}
{tempo: 96}
{time: 4/4}
{capo: 0}
{x-app-id: sample-weekend}
{x-tags: 指法,練習}

{comment: 每個和弦四拍，注意右手穩定}
[D]  [A]  [Bm7]  [G]
[D/F#]  [Em7]  [A7]  [D]
`,
];

export const SAMPLE_SONGS: SongRecord[] = SOURCES.map((source, index) => {
  const document = parseChordPro(source);
  return {
    id: document.metadata.appId,
    fileRef: { scheme: "memory", uri: `memory://${document.metadata.appId}`, displayName: `${document.metadata.title}.cho` },
    document,
    modifiedAt: Date.now() - index * 86400000,
    lastOpenedAt: Date.now() - index * 3600000,
    favorite: index === 0,
  };
});
