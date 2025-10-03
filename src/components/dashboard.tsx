'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Progress } from './ui/progress'
import { formatCurrency, formatDate } from '@/lib/utils'
import dynamic from 'next/dynamic'

const PieChart = dynamic(() => import('recharts').then(mod => ({ default: mod.PieChart })), { ssr: false })
const Pie = dynamic(() => import('recharts').then(mod => ({ default: mod.Pie })), { ssr: false })
const Cell = dynamic(() => import('recharts').then(mod => ({ default: mod.Cell })), { ssr: false })
const ResponsiveContainer = dynamic(() => import('recharts').then(mod => ({ default: mod.ResponsiveContainer })), { ssr: false })
const Tooltip = dynamic(() => import('recharts').then(mod => ({ default: mod.Tooltip })), { ssr: false })
import { TrendingUp, TrendingDown, DollarSign, Target } from 'lucide-react'

interface DashboardData {
  period: string
  startDate: string
  endDate: string
  totalExpenses: number
  totalBudget: number
  budgetProgress: Array<{
    id: string
    category: {
      id: string
      name: string
      color: string | null
    }
    amount: number
    spent: number
    remaining: number
    percentage: number
    isOverBudget: boolean
    period: string
  }>
  recentExpenses: Array<{
    id: string
    amount: number
    description: string | null
    date: string
    category: {
      id: string
      name: string
      color: string | null
    }
  }>
  categorySpending: Array<{
    categoryId: string
    category: {
      name: string
      color: string | null
    } | null
    total: number
  }>
}

export default function Dashboard() {
  const { status } = useSession()
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month')

  useEffect(() => {
    if (status === 'authenticated') {
      fetchDashboardData()
    }
  }, [status, period])

  const fetchDashboardData = async () => {
    try {
      const response = await fetch(`/api/dashboard?period=${period}`)
      if (response.ok) {
        const data = await response.json()
        setDashboardData(data)
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">デモモード - 認証設定が必要です</h1>
          <p className="text-gray-600 mb-4">Google OAuth設定後にログイン機能が利用できます</p>
          <Button onClick={() => window.location.href = '/api/auth/signin'}>
            ログイン設定
          </Button>
        </div>
      </div>
    )
  }

  if (!dashboardData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">データを読み込めませんでした</h1>
          <Button onClick={fetchDashboardData}>再試行</Button>
        </div>
      </div>
    )
  }

  const { totalExpenses, totalBudget, budgetProgress, recentExpenses, categorySpending } = dashboardData

  const pieChartData = categorySpending.map(item => ({
    name: item.category?.name || '未分類',
    value: item.total,
    color: item.category?.color || '#94a3b8'
  }))


  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d']

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">予算管理ダッシュボード</h1>
          <p className="text-gray-600">
            {formatDate(dashboardData.startDate)} - {formatDate(dashboardData.endDate)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={period === 'week' ? 'default' : 'outline'}
            onClick={() => setPeriod('week')}
            size="sm"
          >
            週間
          </Button>
          <Button
            variant={period === 'month' ? 'default' : 'outline'}
            onClick={() => setPeriod('month')}
            size="sm"
          >
            月間
          </Button>
          <Button
            variant={period === 'year' ? 'default' : 'outline'}
            onClick={() => setPeriod('year')}
            size="sm"
          >
            年間
          </Button>
        </div>
      </div>

      {/* サマリーカード */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">総支出</CardTitle>
            <DollarSign className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalExpenses)}</div>
            <p className="text-xs text-gray-500">
              今期間
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">総予算</CardTitle>
            <Target className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalBudget)}</div>
            <p className="text-xs text-gray-500">
              設定済み予算
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">予算残高</CardTitle>
            {totalBudget - totalExpenses >= 0 ? (
              <TrendingUp className="h-4 w-4 text-green-600" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-600" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalBudget - totalExpenses >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(totalBudget - totalExpenses)}
            </div>
            <p className="text-xs text-gray-500">
              {totalBudget > 0 ? `${((totalExpenses / totalBudget) * 100).toFixed(1)}% 使用` : '予算未設定'}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* 予算進捗 */}
        <Card>
          <CardHeader>
            <CardTitle>予算進捗</CardTitle>
            <CardDescription>
              カテゴリ別の予算使用状況
            </CardDescription>
          </CardHeader>
          <CardContent>
            {budgetProgress.length > 0 ? (
              <div className="space-y-4">
                {budgetProgress.map((budget) => (
                  <div key={budget.id} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">
                        {budget.category.name}
                      </span>
                      <span className="text-sm text-gray-500">
                        {formatCurrency(budget.spent)} / {formatCurrency(budget.amount)}
                      </span>
                    </div>
                    <Progress value={budget.percentage} max={100} />
                    <div className="flex justify-between items-center text-xs">
                      <span className={budget.isOverBudget ? 'text-red-600' : 'text-gray-500'}>
                        {budget.percentage.toFixed(1)}% 使用
                      </span>
                      <span className={budget.remaining < 0 ? 'text-red-600' : 'text-green-600'}>
                        残り: {formatCurrency(budget.remaining)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">
                予算が設定されていません
              </div>
            )}
          </CardContent>
        </Card>

        {/* カテゴリ別支出 */}
        <Card>
          <CardHeader>
            <CardTitle>カテゴリ別支出</CardTitle>
            <CardDescription>
              期間内の支出内訳
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pieChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => {
                      const total = pieChartData.reduce((sum, item) => sum + item.value, 0);
                      const numValue = Number(value) || 0;
                      const percent = total > 0 ? (numValue / total) * 100 : 0;
                      return `${name} ${percent.toFixed(0)}%`;
                    }}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-gray-500 py-8">
                支出データがありません
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 最近の支出 */}
      <Card>
        <CardHeader>
          <CardTitle>最近の支出</CardTitle>
          <CardDescription>
            直近10件の支出記録
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentExpenses.length > 0 ? (
            <div className="space-y-4">
              {recentExpenses.map((expense) => (
                <div key={expense.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: expense.category.color || '#94a3b8' }}
                    />
                    <div>
                      <p className="font-medium">{expense.description || '支出'}</p>
                      <p className="text-sm text-gray-500">
                        {expense.category.name} • {formatDate(expense.date)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatCurrency(expense.amount)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              支出記録がありません
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}