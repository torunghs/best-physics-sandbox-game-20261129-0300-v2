# BUILD-NOTES — Runtuh! Bengkel Jembatan (v2)

Rebuild dari nol untuk kompetisi make.fun **best-physics-sandbox-game-20261129-0300**
($100, tutup 30 Nov 2026 10:00 WIB). Sesi ini dimulai SETELAH kompetisi buka;
repo pre-opening (`torunghs/best-physics-sandbox-game-20261129-0300`) TIDAK dipakai —
hanya konsepnya yang diikuti dari BUILD-NOTES.md lama. Semua kode ditulis ulang
dari nol di direktori ini.

## Konsep

Game sandbox fisika bridge-builder berbahasa Indonesia. Pemain membangun jembatan
di atas jurang bersungai (tebing kiri x 0–400, kanan 880–1280, air y=648) dengan
anggaran 60, lalu menguji dengan bola uji 50 kg, roda, peti, dan mobil.

- **Material:** Kayu (1/60px, lipat 20°, regang 12%), Baja (2/60px, lipat 30°,
  regang 10%), Tali (1/80px, hanya tarik, regang 25%).
- **Spawn:** Roda (5), Bola Besi (3, massa 7), Peti (2), Mobil (8, 2 roda + sasis).
- **Tantangan:** JEMBATAN (bola uji 50 kg sampai x>890), MENARA (titik tertinggi),
  KENDARAAN (roda terjauh ke kanan). Rekor di localStorage.
- **Toggle:** Angin [W], Gempa [E] (2,5 dtk), Gravitasi [G] (1.0/0.35).
- **Teknologi:** canvas 2D + WebAudio synth, tanpa library/network. `main.ts`
  Node 22 stdlib-only; `game/` ES modules; `vendor/makefun-game.ts` copy kit
  (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`).

## Mesin fisika (verlet, `game/src/physics.js`)

Solver lunak: 5 iterasi, 1 sub-langkah per frame. Putus hanya oleh regang dan
lipatan sambungan yang bertahan ≥6 frame (lonjakan benturan sesaat tidak mematahkan
balok). Saat balok putus, kecepatan kedua ujungnya diredam 60% supaya tidak ada
cambukan yang melempar titik ke atas layar.

Keputusan penting selama debugging (semua diukur dengan harness
`physics-test.mjs`, bukan ditebak):

- **Tabrakan bola-balok** harus menggeser posisi sebelumnya (`px/py`) juga,
  kalau tidak bola mendapat kecepatan buatan dan terlempar. Satu bola hanya
  ditangani balok yang paling dalam menusuknya; bila tepat di garis balok,
  pakai normal balok. `minDist` tepat = radius (bukan r+3): roda mobil yang
  spawn tepat di atas dek selalu menembus 3px dan merobek sasis.
- **Roda tidak bertabrakan dengan baloknya sendiri** (balok sasis mobil).
- **Sudut lipatan dinormalisasi** (`includedAngle`): selisih mentah `|a1-a2|`
  meloncat di batas ±π dan memicu putus palsu.
- **Tali kendur tidak putus** (cek regang hanya positif untuk tali).
- **Lem kontak:** balok hampir datar menempelkan bola/roda yang ≤3px di
  atasnya dan menyamakan kecepatan vertikalnya dengan balok — kalau tidak,
  roda kehilangan kontak saat dek melendut/membal lalu jatuh menembus balok
  (normal berbalik begitu pusat bola melewati garis balok).
- **Under-truss, bukan top-truss:** diagonal rangka atas selalu memotong jalur
  roda di atas dek — roda yang spawn menempel diagonal terlempar ke atas dan
  merobek mobil. Rangka dipindah ke bawah dek (y+60). Sambungan bawah jangkar
  tidak dibuat (titik menggantung dari satu balok saja merobek rangka).
- **Motor mobil:** kecepatan mendatar seluruh titik mobil (roda + sasis)
  disamakan lalu dipertahankan ~2,2 px/frame — kalau hanya roda yang didorong,
  sasis tertinggal/mendahului dan rangka miring lalu robek.
- **Tidak dipakai:** pegas lentur (melawan solver / terlalu lemah), metrik
  "stress" (tidak membedakan beban vs settling), solver kaku 8 iterasi +
  2 sub-langkah (menumpuk tegangan lalu putus saat settling).
- **Roda di scene build** diletakkan di tebing sebagai properti bengkel, bukan
  di atas dek: di ujung kantilever ia menggelinding jatuh ke sungai; di dekat
  jangkar ia terjebak di sudut V antara dek dan diagonal lalu jatuh menembus
  balok.

## Hasil test (29 Nov 2026, ~05:55 WIB)

Harness Node `physics-test.mjs` (deterministik):

| Adegan | Hasil |
|---|---|
| Dek kayu miring, tanpa beban | 0 putus, lendut 37px — berdiri |
| Dek kayu miring + 3 bola besi | 0 putus, lendut 37px — berdiri |
| build (half-truss cable-stayed) | 0 putus |
| collapse (dek kayu + 4 bola + peti) | 6/6 putus — runtuh total, tanpa cambukan |
| vehicle (truss baja + mobil) | 0 putus — mobil utuh melaju ke x≈811 |
| result (truss baja + bola uji) | 0 putus — bola uji sampai seberang |

Probe CDP (Chrome headless, `file://`): 4 shot OK, **0 console error**.
Playtest CDP (`playtest.mjs`): PASS — title → play, drag balok jadi 1 link
(anggaran 60→58), spawn roda + bola uji (2 bola), 180 langkah, 0 console error.
(Satu balok tunggal putus di bawah roda + bola uji — benar secara fisika.)

Screenshot (1280×720, 67–76 KiB, ≤256 KiB): `1-build.jpg` (half-truss +
properti bengkel), `2-collapse.jpg` (dek runtuh, bola+peti di sungai),
`3-vehicle.jpg` (mobil melintasi truss baja, KENDARAAN 20,6 m),
`4-result.jpg` (banner JEMBATAN LULUS!, bola uji 50 kg di seberang).

Determinisme: `main.ts` dijalankan 2× (`MAKEFUN_OUTPUT_DIR` berbeda) —
output byte-identik (`diff -r` kosong). Dossier 442.339 byte, sha256
`1108ea4e3bd08f8302e74f7b930a9337a69f12f0eba9a0e319cec944cc23575f`.

Catatan: `node --check main.ts` gagal dengan `SyntaxError` pada inline
`type` import — ini juga terjadi pada `starter/main.ts` milik kit, jadi
keterbatasan `node --check`, bukan bug. `node main.ts` berjalan normal
(type stripping Node 24). Semua file `.js`/`.mjs` lolos `node --check`.

## Repo

- Lokal: `~/workspace/makefun/best-physics-sandbox-game-20261129-0300-v2/`
- GitHub: `torunghs/best-physics-sandbox-game-20261129-0300-v2` (publik)
- Wallet owner (`.makefun/owner.json`):
  `4i8nf4d66YZ4mTfSanWHTb5x7gVUnjSomudBfs9fjyQx`
- Referral: `https://make.fun/r/7dkxfn6v`

## File

- `main.ts` — entry program (copy game/ + screenshots/ ke output, buildDossier)
- `game/index.html`, `game/src/*.js` — game (config, random, audio, physics,
  particles, world, render, input, shots, main)
- `screenshots/` — 4 JPEG hasil render asli dari kode game
- `shots.json` — definisi 4 adegan screenshot
- `playtest.mjs`, `probe.mjs`, `shot.mjs` — perkakas CDP (Chrome headless 9226)
- `physics-test.mjs` — harness fisika Node (tanpa browser)
- `serve.ts` — server statis lokal (port 8080; playtest CDP memakai `file://`
  karena Chrome memblokir `http://localhost` via PNA)
