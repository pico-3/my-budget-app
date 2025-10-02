'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'
import { useExpenseStorage, type Expense } from '@/lib/useLocalStorage'

interface Budget {
  id: string;
  amount: number;
  categoryId: string;
  category: { name: string };
}
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts'
import { Calendar, TrendingUp, TrendingDown, FileDown, BarChart3, RefreshCw } from 'lucide-react'
import { startOfMonth, endOfMonth, startOfYear, endOfYear, format } from 'date-fns'

interface ReportData {
  monthlyTrends: Array<{
    month: string
    totalExpenses: number
    categoryBreakdown: Record<string, number>
  }>
  categorySpending: Array<{
    categoryId: string
    categoryName: string
    color: string | null
    total: number
    percentage: number
  }>
  budgetComparison: Array<{
    categoryName: string
    budgetAmount: number
    actualSpent: number
    variance: number
    variancePercentage: number
  }>
  summary: {
    totalExpenses: number
    totalBudget: number
    avgMonthlyExpense: number
    topCategory: string
    topCategoryAmount: number
  }
}

export default function ReportsPage() {
  const { status } = useSession()
  const { expenses } = useExpenseStorage()
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState<'year' | 'month'>('year')
  const [testMode] = useState(true) // デフォルトでテストモードを有効にする
  const [useLocalStorage, setUseLocalStorage] = useState(true) // ローカルストレージデータを使用するかどうか
  const [refreshKey, setRefreshKey] = useState(0) // データ強制更新用

  const setDemoReportData = () => {
    const demoData: ReportData = {
      monthlyTrends: [
        { month: 'Jan 2024', totalExpenses: 42000, categoryBreakdown: { '食費': 18000, '交通費': 12000, '娯楽費': 8000, '学用品': 4000 } },
        { month: 'Feb 2024', totalExpenses: 38000, categoryBreakdown: { '食費': 16000, '交通費': 10000, '娯楽費': 7000, '学用品': 5000 } },
        { month: 'Mar 2024', totalExpenses: 45000, categoryBreakdown: { '食費': 20000, '交通費': 13000, '娯楽費': 9000, '学用品': 3000 } }
      ],
      categorySpending: [
        { categoryId: '1', categoryName: '食費', color: '#ef4444', total: 54000, percentage: 43.2 },
        { categoryId: '2', categoryName: '交通費', color: '#3b82f6', total: 35000, percentage: 28.0 },
        { categoryId: '3', categoryName: '娯楽費', color: '#f59e0b', total: 24000, percentage: 19.2 },
        { categoryId: '4', categoryName: '学用品', color: '#10b981', total: 12000, percentage: 9.6 }
      ],
      budgetComparison: [
        { categoryName: '食費', budgetAmount: 60000, actualSpent: 54000, variance: -6000, variancePercentage: -10.0 },
        { categoryName: '交通費', budgetAmount: 30000, actualSpent: 35000, variance: 5000, variancePercentage: 16.7 }
      ],
      summary: {
        totalExpenses: 125000,
        totalBudget: 150000,
        avgMonthlyExpense: 41667,
        topCategory: '食費',
        topCategoryAmount: 54000
      }
    }
    setReportData(demoData)
  }

  const fetchReportData = useCallback(async () => {
    setLoading(true)
    try {
      const now = new Date()
      const startDate = dateRange === 'year' ? startOfYear(now) : startOfMonth(now)
      const endDate = dateRange === 'year' ? endOfYear(now) : endOfMonth(now)

      // Fetch expenses for the period
      const expensesResponse = await fetch(`/api/expenses?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`)
      const expenses = expensesResponse.ok ? await expensesResponse.json() : []

      // Fetch budgets
      const budgetsResponse = await fetch('/api/budgets')
      const budgets = budgetsResponse.ok ? await budgetsResponse.json() : []

      // Process data for reports
      const processedData = processReportData(expenses, budgets)
      setReportData(processedData)
    } catch (error) {
      console.error('Error fetching report data:', error)
    } finally {
      setLoading(false)
    }
  }, [dateRange])

  // ローカルストレージのデータからレポートを生成
  const generateReportFromLocalStorage = useCallback(() => {
    console.log('generateReportFromLocalStorage called', { expensesCount: expenses.length, dateRange })

    if (expenses.length === 0) {
      // ローカルストレージにデータがない場合はデモデータを表示
      console.log('No expenses found, setting demo data')
      setDemoReportData()
      return
    }

    // ローカルストレージのデータを処理してレポートデータを生成
    const now = new Date()
    const startDate = dateRange === 'year' ? new Date(now.getFullYear(), 0, 1) : new Date(now.getFullYear(), now.getMonth(), 1)
    const endDate = dateRange === 'year' ? new Date(now.getFullYear(), 11, 31) : new Date(now.getFullYear(), now.getMonth() + 1, 0)

    console.log('Date range:', { startDate, endDate, dateRange })

    // 期間内の支出をフィルタリング
    const filteredExpenses = expenses.filter((expense: Expense) => {
      const expenseDate = new Date(expense.date)
      const isInRange = expenseDate >= startDate && expenseDate <= endDate
      if (!isInRange) {
        console.log('Expense filtered out:', expense.date, expenseDate)
      }
      return isInRange
    })

    console.log('Filtered expenses:', filteredExpenses.length, filteredExpenses)

    const processedData = processReportData(filteredExpenses, [])
    console.log('Processed report data:', processedData)
    setReportData(processedData)
  }, [expenses, dateRange])

  useEffect(() => {
    console.log('useEffect triggered', { testMode, useLocalStorage, expensesLength: expenses.length })
    if (testMode && useLocalStorage) {
      // ローカルストレージデータを使用
      generateReportFromLocalStorage()
      setLoading(false)
    } else if (testMode) {
      // デモデータを使用
      setDemoReportData()
      setLoading(false)
    } else if (status === 'authenticated') {
      fetchReportData()
    }
  }, [status, dateRange, testMode, useLocalStorage, expenses, generateReportFromLocalStorage, refreshKey])

  const processReportData = (expenses: Expense[], budgets: Budget[]): ReportData => {
    console.log('=== processReportData called ===')
    console.log('Input expenses:', expenses)
    console.log('Input budgets:', budgets)

    // Monthly trends
    const monthlyMap = new Map()
    expenses.forEach(expense => {
      console.log('Processing expense for monthly trends:', expense)
      const expenseDate = new Date(expense.date)
      const month = format(expenseDate, 'yyyy-MM')
      if (!monthlyMap.has(month)) {
        monthlyMap.set(month, { totalExpenses: 0, categoryBreakdown: {} })
      }
      const monthData = monthlyMap.get(month)
      monthData.totalExpenses += expense.amount
      monthData.categoryBreakdown[expense.category.name] = (monthData.categoryBreakdown[expense.category.name] || 0) + expense.amount
    })

    const monthlyTrends = Array.from(monthlyMap.entries()).map(([month, data]) => ({
      month: format(new Date(month), 'MMM yyyy'),
      ...data
    })).sort((a, b) => a.month.localeCompare(b.month))

    console.log('Monthly trends:', monthlyTrends)

    // Category spending
    const categoryMap = new Map()
    let totalExpenses = 0
    expenses.forEach(expense => {
      console.log('Processing expense for category spending:', expense)
      totalExpenses += expense.amount
      const key = expense.category.name // カテゴリ名をキーにする
      console.log('Category key:', key)
      if (!categoryMap.has(key)) {
        categoryMap.set(key, {
          categoryId: expense.category.id,
          categoryName: expense.category.name,
          color: expense.category.color,
          total: 0
        })
        console.log('Created new category entry:', categoryMap.get(key))
      }
      categoryMap.get(key).total += expense.amount
      console.log('Updated category total:', categoryMap.get(key))
    })

    console.log('Final categoryMap:', Array.from(categoryMap.entries()))
    console.log('Total expenses calculated:', totalExpenses)

    const categorySpending = Array.from(categoryMap.values()).map(cat => ({
      ...cat,
      percentage: totalExpenses > 0 ? (cat.total / totalExpenses) * 100 : 0
    })).sort((a, b) => b.total - a.total)

    console.log('Final categorySpending:', categorySpending)

    // Budget comparison
    const budgetComparison = budgets.map((budget: Budget) => {
      const actualSpent = expenses
        .filter(exp => exp.category.id === budget.categoryId)
        .reduce((sum, exp) => sum + exp.amount, 0)

      const variance = actualSpent - budget.amount
      const variancePercentage = budget.amount > 0 ? (variance / budget.amount) * 100 : 0

      return {
        categoryName: budget.category.name,
        budgetAmount: budget.amount,
        actualSpent,
        variance,
        variancePercentage
      }
    })

    // Summary
    const totalBudget = budgets.reduce((sum: number, budget: Budget) => sum + budget.amount, 0)
    const avgMonthlyExpense = monthlyTrends.length > 0 ?
      monthlyTrends.reduce((sum, month) => sum + month.totalExpenses, 0) / monthlyTrends.length : 0

    const topCategory = categorySpending.length > 0 ? categorySpending[0] : null

    const result = {
      monthlyTrends,
      categorySpending,
      budgetComparison,
      summary: {
        totalExpenses,
        totalBudget,
        avgMonthlyExpense,
        topCategory: topCategory?.categoryName || '未分類',
        topCategoryAmount: topCategory?.total || 0
      }
    }

    console.log('=== processReportData result ===')
    console.log('Final result:', result)
    console.log('=== processReportData end ===')

    return result
  }

  const exportData = () => {
    // 最新のローカルストレージデータから直接レポートデータを生成
    let currentReportData = reportData

    if (testMode && useLocalStorage && expenses.length > 0) {
      console.log('Generating fresh report data for export from expenses:', expenses)

      // 期間フィルタリング
      const now = new Date()
      const startDate = dateRange === 'year' ? new Date(now.getFullYear(), 0, 1) : new Date(now.getFullYear(), now.getMonth(), 1)
      const endDate = dateRange === 'year' ? new Date(now.getFullYear(), 11, 31) : new Date(now.getFullYear(), now.getMonth() + 1, 0)

      const filteredExpenses = expenses.filter((expense: Expense) => {
        const expenseDate = new Date(expense.date)
        return expenseDate >= startDate && expenseDate <= endDate
      })

      console.log('Filtered expenses for export:', filteredExpenses)
      currentReportData = processReportData(filteredExpenses, [])
      console.log('Fresh report data for export:', currentReportData)
    }

    if (!currentReportData) {
      console.log('No reportData available for export')
      return
    }

    console.log('Exporting reportData:', currentReportData)
    console.log('Category spending data:', currentReportData.categorySpending)

    // CSVヘッダーとデータ行を作成
    const csvData = [
      ['カテゴリ', '支出額', '割合', '色'],
      ...currentReportData.categorySpending.map(cat => {
        console.log('Processing category for CSV:', cat)
        return [
          `"${cat.categoryName}"`, // 日本語文字列をダブルクォートで囲む
          cat.total.toString(),
          `"${cat.percentage.toFixed(1)}%"`,
          `"${cat.color || '#000000'}"`
        ]
      })
    ]

    // CSV文字列を作成
    const csvContent = csvData.map(row => row.join(',')).join('\r\n')

    // UTF-8 BOMを追加して文字化けを防ぐ
    const bom = '\uFEFF'
    const csvWithBom = bom + csvContent

    // Blobを作成（UTF-8 BOM付き）
    const blob = new Blob([csvWithBom], {
      type: 'text/csv;charset=utf-8;'
    })

    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `支出分析レポート_${format(new Date(), 'yyyy-MM-dd')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const forceRefresh = () => {
    console.log('Force refresh triggered')
    setRefreshKey(prev => prev + 1)
  }

  if (status === 'loading' || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!testMode && status === 'unauthenticated') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">ログインが必要です</h1>
          <Button onClick={() => window.location.href = '/api/auth/signin'}>
            ログイン
          </Button>
        </div>
      </div>
    )
  }

  if (!reportData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">レポートを生成できませんでした</h1>
          <Button onClick={fetchReportData}>再試行</Button>
        </div>
      </div>
    )
  }

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#ff7c7c']

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">レポート分析</h1>
          <p className="text-gray-600">支出の詳細分析とトレンド</p>
          {testMode && (
            <div className="mt-2 flex gap-2 flex-wrap">
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                🧪 テストモード
              </span>
              {useLocalStorage ? (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  📊 実際のデータ ({expenses.length}件)
                </span>
              ) : (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                  🎭 デモデータ
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={useLocalStorage ? 'default' : 'outline'}
            onClick={() => setUseLocalStorage(true)}
            size="sm"
          >
            実際のデータ
          </Button>
          <Button
            variant={!useLocalStorage ? 'default' : 'outline'}
            onClick={() => setUseLocalStorage(false)}
            size="sm"
          >
            デモデータ
          </Button>
          <Button
            variant={dateRange === 'month' ? 'default' : 'outline'}
            onClick={() => setDateRange('month')}
            size="sm"
          >
            今月
          </Button>
          <Button
            variant={dateRange === 'year' ? 'default' : 'outline'}
            onClick={() => setDateRange('year')}
            size="sm"
          >
            今年
          </Button>
          <Button variant="outline" onClick={forceRefresh}>
            <RefreshCw className="h-4 w-4 mr-2" />
            更新
          </Button>
          <Button variant="outline" onClick={exportData}>
            <FileDown className="h-4 w-4 mr-2" />
            エクスポート
          </Button>
        </div>
      </div>

      {/* サマリーカード */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">総支出</CardTitle>
            <TrendingUp className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(reportData.summary.totalExpenses)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">月平均支出</CardTitle>
            <BarChart3 className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(reportData.summary.avgMonthlyExpense)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">最大支出カテゴリ</CardTitle>
            <TrendingDown className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">{reportData.summary.topCategory}</div>
            <p className="text-xs text-gray-500">
              {formatCurrency(reportData.summary.topCategoryAmount)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">予算達成率</CardTitle>
            <Calendar className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {reportData.summary.totalBudget > 0
                ? `${((reportData.summary.totalExpenses / reportData.summary.totalBudget) * 100).toFixed(1)}%`
                : 'N/A'
              }
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* 月次トレンド */}
        <Card>
          <CardHeader>
            <CardTitle>支出トレンド</CardTitle>
          </CardHeader>
          <CardContent>
            {reportData.monthlyTrends.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={reportData.monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis tickFormatter={(value: number) => `¥${value.toLocaleString()}`} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Line
                    type="monotone"
                    dataKey="totalExpenses"
                    stroke="#8884d8"
                    strokeWidth={2}
                    dot={{ fill: '#8884d8' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-gray-500 py-8">
                データがありません
              </div>
            )}
          </CardContent>
        </Card>

        {/* カテゴリ別円グラフ */}
        <Card>
          <CardHeader>
            <CardTitle>カテゴリ別支出割合</CardTitle>
          </CardHeader>
          <CardContent>
            {reportData.categorySpending.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={reportData.categorySpending}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    label={(props: any) => `${props.categoryName} ${props.percentage.toFixed(1)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="total"
                  >
                    {reportData.categorySpending.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-gray-500 py-8">
                データがありません
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 予算比較 */}
      {reportData.budgetComparison.length > 0 && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>予算 vs 実績</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={reportData.budgetComparison}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="categoryName" />
                <YAxis tickFormatter={(value: number) => `¥${value.toLocaleString()}`} />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Bar dataKey="budgetAmount" fill="#82ca9d" name="予算" />
                <Bar dataKey="actualSpent" fill="#8884d8" name="実績" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* カテゴリ詳細 */}
      <Card>
        <CardHeader>
          <CardTitle>カテゴリ別詳細</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {reportData.categorySpending.map((category, index) => (
              <div key={category.categoryId} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="text-lg font-bold text-gray-500">
                    #{index + 1}
                  </div>
                  <div
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: category.color || COLORS[index % COLORS.length] }}
                  />
                  <div>
                    <p className="font-medium">{category.categoryName}</p>
                    <p className="text-sm text-gray-500">
                      全体の {category.percentage.toFixed(1)}%
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold">{formatCurrency(category.total)}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}