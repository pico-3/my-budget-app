'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, Edit, Trash2, Calendar, DollarSign, CreditCard, Banknote, Smartphone, Download } from 'lucide-react'
import ExpenseForm from '@/components/expense-form'
import { useSupabaseExpenses, type SupabaseExpense } from '@/lib/useSupabaseExpenses'
import { useExpenseStorage, type Expense } from '@/lib/useLocalStorage'
import { toast } from '@/components/ui/toast'

// カテゴリデータ定義
const categories = [
  { id: 1, name: '食費', color: '#ef4444' },
  { id: 2, name: '交通費', color: '#3b82f6' },
  { id: 3, name: '娯楽費', color: '#f59e0b' },
  { id: 4, name: '学用品', color: '#10b981' },
  { id: 5, name: '日用品', color: '#8b5cf6' },
  { id: 6, name: '家計費', color: '#f97316' }
]

// ユーティリティ関数を直接定義
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY'
  }).format(amount)
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}


const getPaymentMethodLabel = (method: string) => {
  switch (method) {
    case 'CASH':
      return '現金'
    case 'CREDIT_CARD':
      return 'クレジットカード'
    case 'ELECTRONIC_MONEY':
      return '電子マネー'
    default:
      return method
  }
}

const getPaymentMethodIcon = (method: string) => {
  switch (method) {
    case 'CASH':
      return <Banknote className="h-4 w-4" />
    case 'CREDIT_CARD':
      return <CreditCard className="h-4 w-4" />
    case 'ELECTRONIC_MONEY':
      return <Smartphone className="h-4 w-4" />
    default:
      return <DollarSign className="h-4 w-4" />
  }
}

export default function ExpensesPage() {
  const supabaseData = useSupabaseExpenses('550e8400-e29b-41d4-a716-446655440000')
  const localStorageData = useExpenseStorage()
  const [showForm, setShowForm] = useState(false)
  const [editingExpense, setEditingExpense] = useState<SupabaseExpense | Expense | null>(null)
  const [testMode, setTestMode] = useState(true) // テストモードに変更

  // テストモードではローカルストレージ、本番ではSupabaseを使用
  const expenses = testMode ? localStorageData.expenses : supabaseData.expenses
  const loading = testMode ? false : supabaseData.loading
  const error = testMode ? null : supabaseData.error

  const addExpenseLocal = localStorageData.addExpense
  const deleteExpenseLocal = localStorageData.deleteExpense
  const updateExpenseLocal = localStorageData.updateExpense


  const handleExpenseAdded = (expenseData?: {
    amount: number
    description: string | null
    date: string
    paymentMethod: string
    location: string | null
    categoryId: string
  }) => {
    if (testMode && expenseData) {
      // テストモードではローカルストレージに保存
      const categoryData = categories.find(cat => cat.id.toString() === expenseData.categoryId)
      const newExpense: Expense = {
        id: Date.now().toString(),
        amount: expenseData.amount,
        description: expenseData.description,
        date: expenseData.date,
        paymentMethod: expenseData.paymentMethod,
        location: expenseData.location,
        category: {
          id: expenseData.categoryId,
          name: categoryData?.name || '未分類',
          color: categoryData?.color || '#94a3b8'
        }
      }
      addExpenseLocal(newExpense)
    }
    setShowForm(false)
    setEditingExpense(null)
  }

  const handleDelete = async (expenseId: string) => {
    if (!confirm('この支出を削除しますか？')) return

    try {
      if (testMode) {
        deleteExpenseLocal(expenseId)
        toast.success('支出を削除しました')
      } else {
        await supabaseData.deleteExpense(expenseId)
        toast.success('支出を削除しました')
      }
    } catch (error) {
      console.error('Error deleting expense:', error)
      toast.error('削除に失敗しました')
    }
  }

  const handleEdit = (expense: SupabaseExpense | Expense) => {
    setEditingExpense(expense)
    setShowForm(true)
  }

  const exportToCSV = () => {
    if (expenses.length === 0) {
      toast.warning('エクスポートする支出データがありません')
      return
    }

    const headers = ['日付', 'カテゴリ', '説明', '金額', '場所']
    const csvData = [
      headers,
      ...expenses.map(expense => [
        new Date(expense.date).toLocaleDateString('ja-JP'),
        ('category' in expense && typeof expense.category === 'string') ? expense.category : (expense as Expense).category.name,
        expense.description || '',
        expense.amount.toString(),
        ('location' in expense) ? (expense as Expense).location || '' : ''
      ])
    ]

    const csvContent = csvData.map(row =>
      row.map(field => `"${field.toString().replace(/"/g, '""')}"`).join(',')
    ).join('\n')

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `支出詳細データ_${new Date().toLocaleDateString('ja-JP').replace(/\//g, '-')}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    toast.success('CSVファイルをダウンロードしました')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-6">
        <div className="text-center text-red-600 py-8">
          <p className="text-lg font-medium">エラーが発生しました</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    )
  }

  if (showForm) {
    return (
      <div className="container mx-auto px-4 py-6">
        <ExpenseForm
          onExpenseAdded={handleExpenseAdded}
          onClose={() => setShowForm(false)}
          testMode={testMode}
          initialExpense={editingExpense ? {
            id: editingExpense.id,
            amount: editingExpense.amount,
            description: editingExpense.description,
            date: editingExpense.date,
            paymentMethod: 'CASH',
            location: null,
            categoryId: '1',
            budgetId: null,
          } : undefined}
        />
      </div>
    )
  }

  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0)

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">支出管理</h1>
          <p className="text-gray-600">支出の記録と編集</p>
          {testMode && (
            <div className="mt-2">
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                🧪 テストモード
              </span>
            </div>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={exportToCSV} size="sm">
            <Download className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">CSVエクスポート</span>
          </Button>
          <Button onClick={() => setShowForm(true)} size="sm">
            <Plus className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">支出を追加</span>
            <span className="sm:hidden">追加</span>
          </Button>
        </div>
      </div>

      {/* サマリーカード */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">総支出</CardTitle>
            <DollarSign className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalExpenses)}</div>
            <p className="text-xs text-gray-500">
              {expenses.length} 件の支出
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">直近の支出</CardTitle>
            <Calendar className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {expenses.length > 0 ? formatDate(expenses[0].date) : '支出なし'}
            </div>
            <p className="text-xs text-gray-500">
              最後の支出日
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 支出リスト */}
      <Card>
        <CardHeader>
          <CardTitle>支出履歴</CardTitle>
        </CardHeader>
        <CardContent>
          {expenses.length > 0 ? (
            <div className="space-y-4">
              {expenses.map((expense) => (
                <div key={expense.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg hover:bg-gray-50 gap-3">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{
                        backgroundColor: ('category' in expense && typeof expense.category === 'string') ? '#3b82f6' : ((expense as Expense).category.color || '#3b82f6')
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{expense.description || '支出'}</p>
                      <div className="flex flex-wrap items-center gap-1 text-sm text-gray-500">
                        <span>{('category' in expense && typeof expense.category === 'string') ? expense.category : (expense as Expense).category.name}</span>
                        <span>• {formatDate(expense.date)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-2">
                    <div className="text-right">
                      <p className="font-bold text-lg sm:text-base">{formatCurrency(expense.amount)}</p>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(expense)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(expense.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">支出記録がありません</p>
              <p className="text-sm">最初の支出を追加してみましょう</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}