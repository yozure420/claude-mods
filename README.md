# claude-mods

Claude Code の見た目を変える mod が 2 つ入っています。表示もセリフも日本語です。

<img src="assets/tora.svg" alt="とらさん" width="96">

| mod | できること | コマンド |
| --- | --- | --- |
| `cat-spinner` | 作業中の表示を、走る茶トラ猫「とらさん」に変える | `/tora` 入力欄の上のとらさんを出す・しまう |
| `token-meter` | 作業ごとのトークン使用量と、会話・プランの残りを横のパネルに出す | `/tokens` パネルを開く・閉じる |

## 入れ方

ターミナルの Claude Code で、使いたいほうを 1 行ずつ打ちます。

```
/plugin install cat-spinner --marketplace yozure420/claude-mods
```

```
/plugin install token-meter --marketplace yozure420/claude-mods
```

`Add marketplace?` と聞かれたら `y`、次の画面で user を選ぶと、以後すべてのセッションで動きます。

デスクトップアプリでは、入力欄の横の「+」→ Plugins → Add marketplace に `yozure420/claude-mods` を入れ、Add plugin で追加します。

## cat-spinner

- ターミナルでは、作業中に大きなとらさんが画面を走り、ふだんは入力欄の上にいます。
- デスクトップアプリと Web 版では、作業中だけ、小さなとらさんが文字の左を走ります。
- 「とらさん、元気？」のように話しかけると返事をします。

**Claude に送る内容が変わる場合があります。** 「とらさん」を含む 20 文字以内の雑談だけ、「とらさんとして短く返事をして」という指示を Claude 向けに添えます。それ以外のプロンプトには何も足しません。

## token-meter

時刻は日本時間で表示します。ほかの地域で使うときは、入れるときの設定画面で「時差」を変えてください（例: イギリスの冬時間は 0）。夏時間は自動では切り替わりません。

## 安全について

どちらの mod も、ネット通信、ファイルの読み書き、外部コマンドの実行はしません。token-meter の記録は、そのセッションの中だけに残ります。

## 開発

```
claude plugin validate ./cat-spinner
claude plugin test ./cat-spinner
```

## ライセンス

[MIT](LICENSE)
