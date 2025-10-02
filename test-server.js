const express = require('express');
const app = express();
const port = 3000;

app.get('/', (req, res) => {
  res.send(`
    <html>
      <body>
        <h1>🎉 サーバー接続成功！</h1>
        <p>予算管理アプリのテストサーバーです</p>
        <p>時刻: ${new Date().toLocaleString('ja-JP')}</p>
        <hr>
        <h2>次のステップ:</h2>
        <p>このページが表示されたら、メインアプリを起動します</p>
      </body>
    </html>
  `);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`🚀 テストサーバーが起動しました: http://localhost:${port}`);
});