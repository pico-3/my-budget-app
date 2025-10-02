'use client'

import { useState } from 'react'
import { useSession, signIn, signOut } from 'next-auth/react'
import Link from 'next/link'

// カテゴリデータ定義
const categories = [
  { id: 1, name: '食費', emoji: '🍽️', color: '#ef4444', details: 'コンビニ、外食、食材、学食' },
  { id: 2, name: '交通費', emoji: '🚃', color: '#3b82f6', details: '電車、バス、ガソリン' },
  { id: 3, name: '娯楽費', emoji: '🎮', color: '#f59e0b', details: '映画、ゲーム、友人との遊び' },
  { id: 4, name: '学用品', emoji: '📚', color: '#10b981', details: '教科書、文具、プリント代' },
  { id: 5, name: '日用品', emoji: '🏠', color: '#8b5cf6', details: '洗剤、シャンプーなど' },
  { id: 6, name: '家計費', emoji: '💰', color: '#f97316', details: '家賃、水道光熱費、通信費' }
]

// デモデータをカテゴリ別に分類
const categoryExpenses = [
  { categoryId: 1, amount: 12800, percentage: 28.3 },
  { categoryId: 2, amount: 8500, percentage: 18.8 },
  { categoryId: 3, amount: 7200, percentage: 15.9 },
  { categoryId: 4, amount: 6300, percentage: 13.9 },
  { categoryId: 5, amount: 5480, percentage: 12.1 },
  { categoryId: 6, amount: 5000, percentage: 11.0 }
]

export default function Home() {
  const [showDashboard, setShowDashboard] = useState(false)
  const { data: session, status } = useSession()

  const toggleDashboard = () => {
    setShowDashboard(!showDashboard)
  }

  if (showDashboard) {
    return (
      <div className="container mx-auto px-4 py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">予算管理ダッシュボード（デモモード）</h1>
            <p className="text-gray-600 text-sm mt-1">
              {new Date().toLocaleDateString('ja-JP', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                weekday: 'short'
              })}
            </p>
          </div>
          <button
            onClick={toggleDashboard}
            className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 transition-colors"
          >
            通常表示に戻る
          </button>
        </div>

        {/* サマリーカード */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow border">
            <h3 className="text-sm font-medium text-gray-500 mb-2">総支出</h3>
            <p className="text-2xl font-bold">¥45,280</p>
            <p className="text-xs text-gray-500">今月</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow border">
            <h3 className="text-sm font-medium text-gray-500 mb-2">総予算</h3>
            <p className="text-2xl font-bold">¥80,000</p>
            <p className="text-xs text-gray-500">設定済み予算</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow border">
            <h3 className="text-sm font-medium text-gray-500 mb-2">予算残高</h3>
            <p className="text-2xl font-bold text-green-600">¥34,720</p>
            <p className="text-xs text-gray-500">56.6% 使用</p>
          </div>
        </div>

        {/* カテゴリ別支出 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* カテゴリ一覧 */}
          <div className="bg-white p-6 rounded-lg shadow border">
            <h3 className="text-lg font-bold mb-4">支出カテゴリ</h3>
            <div className="space-y-3">
              {categories.map(category => {
                const expense = categoryExpenses.find(e => e.categoryId === category.id)
                return (
                  <div key={category.id} className="flex items-center justify-between p-3 bg-gray-50 rounded hover:bg-gray-100 transition-colors">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 rounded-full" style={{ backgroundColor: `${category.color}20` }}>
                        <span className="text-xl">{category.emoji}</span>
                      </div>
                      <div>
                        <p className="font-medium">{category.name}</p>
                        <p className="text-xs text-gray-500">{category.details}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold" style={{ color: category.color }}>
                        ¥{expense?.amount.toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-500">{expense?.percentage}%</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* カテゴリ別円グラフ風表示 */}
          <div className="bg-white p-6 rounded-lg shadow border">
            <h3 className="text-lg font-bold mb-4">カテゴリ別支出割合</h3>
            <div className="space-y-3">
              {categories.map(category => {
                const expense = categoryExpenses.find(e => e.categoryId === category.id)
                return (
                  <div key={category.id} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium flex items-center space-x-2">
                        <span>{category.emoji}</span>
                        <span>{category.name}</span>
                      </span>
                      <span className="text-sm text-gray-500">{expense?.percentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="h-2 rounded-full"
                        style={{
                          width: `${expense?.percentage}%`,
                          backgroundColor: category.color
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg">
          <div className="flex items-center space-x-2">
            <span className="text-lg">ℹ️</span>
            <div>
              <p className="font-medium">デモモード</p>
              <p className="text-sm">6種類のカテゴリで分類表示中。実際のデータではありません。</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-4">予算管理アプリ</h1>
        <p className="text-gray-600 mb-8">アプリが正常に動作しています</p>
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-6">
          ✅ サーバー接続成功
        </div>
        <div className="space-y-4">
          <button
            onClick={toggleDashboard}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium mr-4"
          >
            ダッシュボードを表示（デモ）
          </button>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <h2 className="text-xl font-semibold mb-4">実際の支出管理機能</h2>

            {/* 一時的に認証をスキップして直接アクセス可能にする */}
            <div className="space-y-3">
              <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded mb-4">
                ℹ️ テストモード: 認証なしで機能をテストできます
              </div>
              <div className="flex gap-3 flex-wrap">
                <Link
                  href="/expenses"
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                >
                  📝 支出管理をテスト
                </Link>
                <Link
                  href="/reports"
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium"
                >
                  📊 レポートをテスト
                </Link>
              </div>

              {/* オリジナルの認証機能も残しておく */}
              <div className="mt-6 pt-4 border-t border-gray-300">
                <h3 className="text-sm font-medium text-gray-600 mb-2">認証機能テスト（オプション）</h3>
                <div className="bg-blue-50 border border-blue-200 text-blue-700 px-3 py-2 rounded text-xs mb-2">
                  ℹ️ 認証なしでも全機能をテストできます
                </div>
                {status === 'loading' ? (
                  <p className="text-gray-600 text-sm">認証状態を確認中...</p>
                ) : session ? (
                  <div className="space-y-2">
                    <p className="text-green-600 text-sm">
                      ✅ ログイン済み: {session.user?.email}
                    </p>
                    <button
                      onClick={() => signOut()}
                      className="px-3 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600"
                    >
                      ログアウト
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => signIn()}
                    className="px-4 py-2 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600"
                  >
                    🔐 NextAuth.js ログインテスト
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
