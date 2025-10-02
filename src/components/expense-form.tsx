'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select'
import { formatCurrency } from '@/lib/utils'
import { Plus, X } from 'lucide-react'
import { toast } from '@/components/ui/toast'

interface Category {
  id: string
  name: string
  color: string | null
}

interface Budget {
  id: string
  amount: number
  spent: number
  remaining: number
  period: string
  category: Category
}

interface ExpenseData {
  amount: number
  description: string | null
  date: string
  paymentMethod: string
  location: string | null
  categoryId: string
  budgetId?: string | null
}

interface ExpenseFormProps {
  onExpenseAdded?: (expenseData?: ExpenseData) => void
  onClose?: () => void
  testMode?: boolean
  initialExpense?: {
    id: string
    amount: number
    description: string | null
    date: string
    paymentMethod: string
    location: string | null
    categoryId: string
    budgetId?: string | null
  }
}

export default function ExpenseForm({ onExpenseAdded, onClose, testMode = false, initialExpense }: ExpenseFormProps) {
  const { data: session } = useSession()
  const [categories, setCategories] = useState<Category[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [loading, setLoading] = useState(false)

  const [formData, setFormData] = useState({
    amount: initialExpense?.amount.toString() || '',
    description: initialExpense?.description || '',
    date: initialExpense ? new Date(initialExpense.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    paymentMethod: initialExpense?.paymentMethod || 'CASH',
    location: initialExpense?.location || '',
    categoryId: initialExpense?.categoryId || '',
    budgetId: initialExpense?.budgetId || '',
  })

  const [newCategory, setNewCategory] = useState('')
  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false)

  useEffect(() => {
    if (testMode) {
      // テストモード用のデモカテゴリ
      setCategories([
        { id: '1', name: '食費', color: '#ef4444' },
        { id: '2', name: '交通費', color: '#3b82f6' },
        { id: '3', name: '娯楽費', color: '#f59e0b' },
        { id: '4', name: '学用品', color: '#10b981' },
        { id: '5', name: '日用品', color: '#8b5cf6' },
        { id: '6', name: '家計費', color: '#f97316' }
      ])
    } else if (session) {
      fetchCategories()
      fetchBudgets()
    }
  }, [session, testMode])

  useEffect(() => {
    if (formData.categoryId) {
      const categoryBudgets = budgets.filter(b => b.category.id === formData.categoryId)
      if (categoryBudgets.length === 0) {
        setFormData(prev => ({ ...prev, budgetId: '' }))
      }
    }
  }, [formData.categoryId, budgets])

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories')
      if (response.ok) {
        const data = await response.json()
        setCategories(data)
      }
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const fetchBudgets = async () => {
    try {
      const response = await fetch('/api/budgets?active=true')
      if (response.ok) {
        const data = await response.json()
        const budgetsWithSpent = data.map((budget: Budget & { expenses: { amount: number }[] }) => ({
          ...budget,
          spent: budget.expenses.reduce((sum: number, exp: { amount: number }) => sum + exp.amount, 0),
          remaining: budget.amount - budget.expenses.reduce((sum: number, exp: { amount: number }) => sum + exp.amount, 0),
        }))
        setBudgets(budgetsWithSpent)
      }
    } catch (error) {
      console.error('Error fetching budgets:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.amount || !formData.categoryId) {
      toast.error('金額とカテゴリは必須です')
      return
    }

    if (parseFloat(formData.amount) <= 0) {
      toast.error('金額は0より大きい値を入力してください')
      return
    }

    setLoading(true)

    try {
      if (testMode) {
        // テストモードでは即座に成功とする
        const expenseData = {
          amount: parseFloat(formData.amount),
          description: formData.description || null,
          date: formData.date,
          paymentMethod: formData.paymentMethod,
          location: formData.location || null,
          categoryId: formData.categoryId,
          budgetId: formData.budgetId || null,
        }

        setTimeout(() => {
          setFormData({
            amount: '',
            description: '',
            date: new Date().toISOString().split('T')[0],
            paymentMethod: 'CASH',
            location: '',
            categoryId: '',
            budgetId: '',
          })
          onExpenseAdded?.(expenseData)
          toast.success('支出を追加しました')
          setLoading(false)
        }, 500) // 少し遅延を入れて保存中の状態を見せる
        return
      }

      const url = initialExpense ? `/api/expenses/${initialExpense.id}` : '/api/expenses'
      const method = initialExpense ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: parseFloat(formData.amount),
          description: formData.description || null,
          date: formData.date,
          paymentMethod: formData.paymentMethod,
          location: formData.location || null,
          categoryId: formData.categoryId,
          budgetId: formData.budgetId || null,
        }),
      })

      if (response.ok) {
        if (!initialExpense) {
          setFormData({
            amount: '',
            description: '',
            date: new Date().toISOString().split('T')[0],
            paymentMethod: 'CASH',
            location: '',
            categoryId: '',
            budgetId: '',
          })
        }
        onExpenseAdded?.()
        onClose?.()
        toast.success(initialExpense ? '支出を更新しました' : '支出を追加しました')
      } else {
        const error = await response.json()
        toast.error(error.error || '保存に失敗しました')
      }
    } catch (error) {
      console.error('Error saving expense:', error)
      toast.error('ネットワークエラーが発生しました')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCategory = async () => {
    if (!newCategory.trim()) return

    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newCategory.trim(),
        }),
      })

      if (response.ok) {
        const category = await response.json()
        setCategories(prev => [...prev, category])
        setFormData(prev => ({ ...prev, categoryId: category.id }))
        setNewCategory('')
        setShowNewCategoryForm(false)
      } else {
        const error = await response.json()
        alert(error.error || 'カテゴリの作成に失敗しました')
      }
    } catch (error) {
      console.error('Error creating category:', error)
      alert('カテゴリの作成に失敗しました')
    }
  }

  const selectedCategoryBudgets = budgets.filter(b => b.category.id === formData.categoryId)

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{initialExpense ? '支出を編集' : '支出を追加'}</CardTitle>
          {onClose && (
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">金額 *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              placeholder="1000"
              value={formData.amount}
              onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">説明</Label>
            <Input
              id="description"
              placeholder="ランチ、交通費など"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">日付</Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="paymentMethod">支払方法</Label>
            <Select value={formData.paymentMethod} onValueChange={(value) => setFormData(prev => ({ ...prev, paymentMethod: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="支払方法を選択" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH">現金</SelectItem>
                <SelectItem value="CREDIT_CARD">クレジットカード</SelectItem>
                <SelectItem value="ELECTRONIC_MONEY">電子マネー</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">場所・店舗</Label>
            <Input
              id="location"
              placeholder="セブンイレブン、JR新宿駅など"
              value={formData.location}
              onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>カテゴリ *</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowNewCategoryForm(!showNewCategoryForm)}
              >
                <Plus className="h-4 w-4 mr-1" />
                新規作成
              </Button>
            </div>

            {showNewCategoryForm && (
              <div className="flex gap-2">
                <Input
                  placeholder="新しいカテゴリ名"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                />
                <Button type="button" size="sm" onClick={handleCreateCategory}>
                  作成
                </Button>
              </div>
            )}

            <Select value={formData.categoryId} onValueChange={(value) => setFormData(prev => ({ ...prev, categoryId: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="カテゴリを選択" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: category.color || '#94a3b8' }}
                      />
                      {category.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedCategoryBudgets.length > 0 && (
            <div className="space-y-2">
              <Label>予算（オプション）</Label>
              <Select value={formData.budgetId} onValueChange={(value) => setFormData(prev => ({ ...prev, budgetId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="予算を選択（任意）" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">予算なし</SelectItem>
                  {selectedCategoryBudgets.map((budget) => (
                    <SelectItem key={budget.id} value={budget.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{budget.category.name} ({budget.period})</span>
                        <span className="text-sm text-gray-500 ml-2">
                          {formatCurrency(budget.remaining)} 残り
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? '保存中...' : (initialExpense ? '更新' : '追加')}
            </Button>
            {onClose && (
              <Button type="button" variant="outline" onClick={onClose}>
                キャンセル
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}