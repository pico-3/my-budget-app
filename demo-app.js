const express = require('express');
const path = require('path');
const app = express();
const port = 3001;

// 静的ファイル
app.use(express.static('public'));
app.use(express.json());

// メモリ内データ（デモ用）
let expenses = [
  { id: 1, amount: 1200, description: '昼食', category: '食費', date: '2024-09-15' },
  { id: 2, amount: 800, description: '交通費', category: '交通', date: '2024-09-14' },
  { id: 3, amount: 3500, description: '書籍', category: '教育', date: '2024-09-13' }
];

let categories = [
  { id: 1, name: '食費', color: '#ff6b6b' },
  { id: 2, name: '交通', color: '#4ecdc4' },
  { id: 3, name: '教育', color: '#45b7d1' }
];

// ルート
app.get('/', (req, res) => {
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);

  res.send(`
    <!DOCTYPE html>
    <html lang="ja">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>My Budget App - デモ版</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                   background: #f5f5f5; color: #333; }
            .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
            .header { background: #2563eb; color: white; padding: 1rem; margin-bottom: 2rem; border-radius: 8px; }
            .nav { display: flex; gap: 1rem; margin-bottom: 2rem; }
            .nav button { padding: 0.5rem 1rem; border: none; border-radius: 4px;
                          background: #e5e7eb; cursor: pointer; transition: all 0.2s; }
            .nav button:hover, .nav button.active { background: #2563eb; color: white; }
            .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                     gap: 1rem; margin-bottom: 2rem; }
            .card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            .card h3 { color: #6b7280; font-size: 0.875rem; margin-bottom: 0.5rem; }
            .card .value { font-size: 1.5rem; font-weight: bold; color: #1f2937; }
            .expenses { background: white; border-radius: 8px; overflow: hidden; }
            .expenses-header { background: #f9fafb; padding: 1rem; border-bottom: 1px solid #e5e7eb; }
            .expense-item { display: flex; justify-content: space-between; align-items: center;
                           padding: 1rem; border-bottom: 1px solid #e5e7eb; }
            .expense-item:last-child { border-bottom: none; }
            .category-dot { width: 12px; height: 12px; border-radius: 50%; margin-right: 8px; }
            .expense-info { display: flex; align-items: center; }
            .add-btn { background: #16a34a; color: white; padding: 0.75rem 1.5rem;
                       border: none; border-radius: 4px; cursor: pointer; margin-bottom: 1rem; }
            .add-btn:hover { background: #15803d; }
            .form-section { background: white; padding: 2rem; border-radius: 8px; margin-bottom: 2rem; }
            .form-group { margin-bottom: 1rem; }
            .form-group label { display: block; margin-bottom: 0.5rem; font-weight: 500; }
            .form-group input, .form-group select { width: 100%; padding: 0.5rem; border: 1px solid #d1d5db;
                                                   border-radius: 4px; font-size: 1rem; }
            .btn { padding: 0.5rem 1rem; border: none; border-radius: 4px; cursor: pointer; margin-right: 0.5rem; }
            .btn-primary { background: #2563eb; color: white; }
            .btn-secondary { background: #6b7280; color: white; }
            .hidden { display: none; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🏦 My Budget App - デモ版</h1>
                <p>Next.js完全版の軽量デモアプリです</p>
            </div>

            <div class="nav">
                <button class="active" onclick="showSection('dashboard')">ダッシュボード</button>
                <button onclick="showSection('expenses')">支出管理</button>
                <button onclick="showSection('reports')">レポート</button>
            </div>

            <!-- ダッシュボード -->
            <div id="dashboard">
                <div class="cards">
                    <div class="card">
                        <h3>総支出</h3>
                        <div class="value">¥${totalExpenses.toLocaleString()}</div>
                    </div>
                    <div class="card">
                        <h3>今月の支出件数</h3>
                        <div class="value">${expenses.length}件</div>
                    </div>
                    <div class="card">
                        <h3>平均支出額</h3>
                        <div class="value">¥${Math.round(totalExpenses / expenses.length).toLocaleString()}</div>
                    </div>
                </div>

                <div class="expenses">
                    <div class="expenses-header">
                        <h3>最近の支出</h3>
                    </div>
                    ${expenses.map(exp => {
                      const category = categories.find(c => c.name === exp.category);
                      return `
                        <div class="expense-item">
                            <div class="expense-info">
                                <div class="category-dot" style="background: ${category?.color || '#gray'}"></div>
                                <div>
                                    <strong>${exp.description}</strong><br>
                                    <small>${exp.category} • ${exp.date}</small>
                                </div>
                            </div>
                            <div><strong>¥${exp.amount.toLocaleString()}</strong></div>
                        </div>
                      `;
                    }).join('')}
                </div>
            </div>

            <!-- 支出管理 -->
            <div id="expenses" class="hidden">
                <button class="add-btn" onclick="toggleAddForm()">+ 支出を追加</button>

                <div id="addForm" class="form-section hidden">
                    <h3>新しい支出を追加</h3>
                    <form onsubmit="addExpense(event)">
                        <div class="form-group">
                            <label>金額</label>
                            <input type="number" id="amount" required>
                        </div>
                        <div class="form-group">
                            <label>説明</label>
                            <input type="text" id="description" required>
                        </div>
                        <div class="form-group">
                            <label>カテゴリ</label>
                            <select id="category" required>
                                ${categories.map(c => `<option value="${c.name}">${c.name}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>日付</label>
                            <input type="date" id="date" value="${new Date().toISOString().split('T')[0]}" required>
                        </div>
                        <button type="submit" class="btn btn-primary">追加</button>
                        <button type="button" class="btn btn-secondary" onclick="toggleAddForm()">キャンセル</button>
                    </form>
                </div>

                <div class="expenses">
                    <div class="expenses-header">
                        <h3>支出一覧</h3>
                    </div>
                    <div id="expensesList">
                        ${expenses.map(exp => {
                          const category = categories.find(c => c.name === exp.category);
                          return `
                            <div class="expense-item">
                                <div class="expense-info">
                                    <div class="category-dot" style="background: ${category?.color || '#gray'}"></div>
                                    <div>
                                        <strong>${exp.description}</strong><br>
                                        <small>${exp.category} • ${exp.date}</small>
                                    </div>
                                </div>
                                <div><strong>¥${exp.amount.toLocaleString()}</strong></div>
                            </div>
                          `;
                        }).join('')}
                    </div>
                </div>
            </div>

            <!-- レポート -->
            <div id="reports" class="hidden">
                <div class="cards">
                    ${categories.map(cat => {
                      const catExpenses = expenses.filter(exp => exp.category === cat.name);
                      const total = catExpenses.reduce((sum, exp) => sum + exp.amount, 0);
                      return `
                        <div class="card">
                            <h3>${cat.name}</h3>
                            <div class="value">¥${total.toLocaleString()}</div>
                            <small>${catExpenses.length}件の支出</small>
                        </div>
                      `;
                    }).join('')}
                </div>

                <div class="expenses">
                    <div class="expenses-header">
                        <h3>📊 カテゴリ別レポート</h3>
                    </div>
                    ${categories.map(cat => {
                      const catExpenses = expenses.filter(exp => exp.category === cat.name);
                      const total = catExpenses.reduce((sum, exp) => sum + exp.amount, 0);
                      const percentage = ((total / totalExpenses) * 100).toFixed(1);
                      return `
                        <div class="expense-item">
                            <div class="expense-info">
                                <div class="category-dot" style="background: ${cat.color}"></div>
                                <strong>${cat.name}</strong>
                            </div>
                            <div>
                                <strong>¥${total.toLocaleString()}</strong><br>
                                <small>${percentage}% of total</small>
                            </div>
                        </div>
                      `;
                    }).join('')}
                </div>
            </div>
        </div>

        <script>
            function showSection(section) {
                // Hide all sections
                document.getElementById('dashboard').classList.add('hidden');
                document.getElementById('expenses').classList.add('hidden');
                document.getElementById('reports').classList.add('hidden');

                // Show selected section
                document.getElementById(section).classList.remove('hidden');

                // Update nav buttons
                document.querySelectorAll('.nav button').forEach(btn => btn.classList.remove('active'));
                event.target.classList.add('active');
            }

            function toggleAddForm() {
                const form = document.getElementById('addForm');
                form.classList.toggle('hidden');
            }

            function addExpense(event) {
                event.preventDefault();
                const amount = document.getElementById('amount').value;
                const description = document.getElementById('description').value;
                const category = document.getElementById('category').value;
                const date = document.getElementById('date').value;

                // Send to server
                fetch('/add-expense', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ amount: parseInt(amount), description, category, date })
                }).then(() => {
                    location.reload(); // Reload to see new expense
                });
            }
        </script>
    </body>
    </html>
  `);
});

// API endpoints
app.post('/add-expense', (req, res) => {
  const { amount, description, category, date } = req.body;
  const newExpense = {
    id: expenses.length + 1,
    amount: parseInt(amount),
    description,
    category,
    date
  };
  expenses.push(newExpense);
  res.json(newExpense);
});

app.get('/api/expenses', (req, res) => {
  res.json(expenses);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`🚀 軽量デモアプリが起動しました: http://localhost:${port}`);
  console.log(`📊 機能: ダッシュボード、支出管理、レポート`);
  console.log(`⚡ Next.js完全版より高速に動作します`);
});