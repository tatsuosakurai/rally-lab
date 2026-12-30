# Rally Lab

ダブルスの陣形練習で、失点したときに「次にどこに立てばいいか」を同じ配球で試せるシミュレーターです。

**ブラウザで試す: https://tatsuosakurai.github.io/rally-lab/**

`index.html` をダウンロードしてブラウザで直接開けば、オフラインでも使えます。

## 技術練習

[strokes/](https://tatsuosakurai.github.io/rally-lab/strokes/) では、フォアハンド、バックハンド、ボレー、サーブを段階に分けて練習できます。
スマホをベンチなどに置き、音と声の案内に合わせて動きます。1セットごとに握りの強さを自己採点すると、次に練習する段階を勧めます。

記録は使っているブラウザの中だけに保存します。オフラインで使うときは、`strokes` フォルダごとダウンロードして `strokes/index.html` を開きます。
練習の段階や判定の理由は [strokes/design.md](strokes/design.md) にあります。

## テスト

Node.js があれば、追加のインストールなしで動きます。

```sh
npm test
```
