# Three.js の配布ファイル

Three.js 0.180.0 のうち、陣形の描画で使う機能を同梱しています。ライセンスは [MIT](LICENSE) です。
ブラウザでローカルファイルを直接開けるように、通常の script 要素から読み込める形式で配布します。

更新する場合は、このリポジトリのルートで以下を実行します。
GLSL の改行や末尾空白が差分の空白検査に掛かるため、テンプレートリテラルを通常の文字列に変換します。

```sh
npm install --prefix .codex/tmp/rally-tools --no-package-lock --ignore-scripts three@0.180.0 esbuild@0.25.10
NODE_PATH="$PWD/.codex/tmp/rally-tools/node_modules" .codex/tmp/rally-tools/node_modules/.bin/esbuild vendor/three/exports.js --bundle --minify --format=iife --global-name=THREE --supported:template-literal=false --outfile=vendor/three/three.min.js
cp .codex/tmp/rally-tools/node_modules/three/LICENSE vendor/three/LICENSE
```
