import { useState } from 'react'

/**
 * ローカルストレージを使用したカスタムフック
 * @param key ストレージキー
 * @param initialValue 初期値
 * @returns [値, セッター関数]
 */
export function useLocalStorage<T>(key: string, initialValue: T) {
  // ステートを初期化
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      // クライアントサイドでのみローカルストレージにアクセス
      if (typeof window === 'undefined') {
        return initialValue
      }

      const item = window.localStorage.getItem(key)
      return item ? JSON.parse(item) : initialValue
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error)
      return initialValue
    }
  })

  // 値を設定する関数
  const setValue = (value: T | ((val: T) => T)) => {
    try {
      // 関数の場合は現在の値を渡して実行
      const valueToStore = value instanceof Function ? value(storedValue) : value
      setStoredValue(valueToStore)

      // クライアントサイドでのみローカルストレージに保存
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore))
      }
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error)
    }
  }

  return [storedValue, setValue] as const
}

// 支出データの型定義
export interface Expense {
  id: string
  amount: number
  description: string | null
  date: string
  paymentMethod: string
  location: string | null
  category: {
    id: string
    name: string
    color: string | null
  }
  budget?: {
    id: string
    amount: number
    period: string
  } | null
}

/**
 * 支出データ用の専用フック
 */
export function useExpenseStorage() {
  const [expenses, setExpenses] = useLocalStorage<Expense[]>('budget-app-expenses', [])

  const addExpense = (expense: Expense) => {
    setExpenses((prev: Expense[]) => [expense, ...prev])
  }

  const updateExpense = (id: string, updatedExpense: Partial<Expense>) => {
    setExpenses((prev: Expense[]) =>
      prev.map((expense: Expense) =>
        expense.id === id ? { ...expense, ...updatedExpense } : expense
      )
    )
  }

  const deleteExpense = (id: string) => {
    setExpenses((prev: Expense[]) => prev.filter((expense: Expense) => expense.id !== id))
  }

  const clearExpenses = () => {
    setExpenses([])
  }

  return {
    expenses,
    setExpenses,
    addExpense,
    updateExpense,
    deleteExpense,
    clearExpenses
  }
}