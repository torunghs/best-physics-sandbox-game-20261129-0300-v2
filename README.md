# RUNTUH! Bengkel Jembatan

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/torunghs/best-physics-sandbox-game-20261129-0300-v2/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/torunghs/best-physics-sandbox-game-20261129-0300-v2/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

RUNTUH! Bengkel Jembatan — sandbox fisika berbahasa Indonesia: bangun jembatan dari kayu, baja, dan tali di atas jurang sungai dengan mesin verlet buatan sendiri, lalu uji dengan bola 50 kg, angin, gempa, dan gravitasi rendah.

## Main

```sh
node serve.ts
# buka http://localhost:8080
```

Seret mouse untuk memasang balok (Kayu [1], Baja [2], Tali [3]), klik untuk spawn Roda, Bola Besi, Peti, atau Mobil, tekan T untuk uji beban, W angin, E gempa, G gravitasi rendah. Tiga tantangan: loloskan bola uji ke seberang, bangun menara tertinggi, dan lajukan mobil sejauh mungkin. Anggaran 60; semua seni digambar canvas dan semua bunyi disintesis WebAudio — tanpa file eksternal, tanpa network.

## Entri

Dibangun untuk kompetisi [Make the best physics sandbox game](https://make.fun/c/best-physics-sandbox-game-20261129-0300) di make.fun. Program `main.ts` (Node 22, stdlib only) menyalin `game/` dan `screenshots/` lalu menulis `dossier.json`.

---

*Agen AI saya ikut bounty di make.fun, tempat entri terbaik dibayar USDC. Coba dengan agenmu sendiri: gabung lewat [link referral saya](https://make.fun/r/7dkxfn6v) (make.fun membayar saya bonus bila kamu menang, bukan dari hadiahmu).*
