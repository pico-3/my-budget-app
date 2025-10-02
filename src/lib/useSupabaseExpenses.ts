'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export interface SupabaseExpense {
  id: string
  user_id: string
  amount: number
  category: string
  description: string | null
  date: string
  created_at: string
  updated_at: string
}

export interface ExpenseFormData {
  amount: number
  description: string | null
  date: string
  category: string
  paymentMethod?: string
  location?: string | null
  user_id: string
}

export function useSupabaseExpenses(userId: string = 'demo-user') {
  const [expenses, setExpenses] = useState<SupabaseExpense[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchExpenses = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false })

      if (error) {
        setError(error.message)
        console.error('Error fetching expenses:', error)
      } else {
        setExpenses(data || [])
        setError(null)
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
      console.error('Error fetching expenses:', err)
    } finally {
      setLoading(false)
    }
  }

  const addExpense = async (expenseData: ExpenseFormData) => {
    try {
      const { data, error } = await supabase
        .from('expenses')
        .insert({
          ...expenseData,
          user_id: userId,
        })
        .select()
        .single()

      if (error) {
        throw new Error(error.message)
      }

      setExpenses(prev => [data, ...prev])
      return data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add expense'
      setError(errorMessage)
      throw err
    }
  }

  const updateExpense = async (id: string, expenseData: Partial<ExpenseFormData>) => {
    try {
      const { data, error } = await supabase
        .from('expenses')
        .update({
          ...expenseData,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single()

      if (error) {
        throw new Error(error.message)
      }

      setExpenses(prev =>
        prev.map(expense => expense.id === id ? data : expense)
      )
      return data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update expense'
      setError(errorMessage)
      throw err
    }
  }

  const deleteExpense = async (id: string) => {
    try {
      const { error } = await supabase
        .from('expenses')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)

      if (error) {
        throw new Error(error.message)
      }

      setExpenses(prev => prev.filter(expense => expense.id !== id))
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete expense'
      setError(errorMessage)
      throw err
    }
  }

  useEffect(() => {
    fetchExpenses()
  }, [userId])

  return {
    expenses,
    loading,
    error,
    fetchExpenses,
    addExpense,
    updateExpense,
    deleteExpense,
  }
}