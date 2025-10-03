import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, startOfYear, endOfYear } from 'date-fns'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'month'

    const now = new Date()
    let startDate: Date
    let endDate: Date

    switch (period) {
      case 'week':
        startDate = startOfWeek(now)
        endDate = endOfWeek(now)
        break
      case 'year':
        startDate = startOfYear(now)
        endDate = endOfYear(now)
        break
      case 'month':
      default:
        startDate = startOfMonth(now)
        endDate = endOfMonth(now)
        break
    }

    // Get active budgets
    const budgets = await prisma.budget.findMany({
      where: {
        userId: session.user.id,
        startDate: { lte: endDate },
        OR: [
          { endDate: null },
          { endDate: { gte: startDate } }
        ]
      },
      include: {
        category: true,
        expenses: {
          where: {
            date: {
              gte: startDate,
              lte: endDate,
            },
          },
          select: {
            amount: true,
          },
        },
      },
    })

    // Get expenses for the period
    const expenses = await prisma.expense.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        categoryRef: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
      },
      orderBy: {
        date: 'desc',
      },
      take: 10,
    })

    // Calculate totals and budget progress
    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0)
    const totalBudget = budgets.reduce((sum, budget) => sum + budget.amount, 0)

    const budgetProgress = budgets.map(budget => {
      const spent = budget.expenses.reduce((sum, expense) => sum + expense.amount, 0)
      const percentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0

      return {
        id: budget.id,
        category: budget.category,
        amount: budget.amount,
        spent,
        remaining: budget.amount - spent,
        percentage: Math.min(percentage, 100),
        isOverBudget: spent > budget.amount,
        period: budget.period,
      }
    })

    // Get category spending breakdown
    const categorySpending = await prisma.expense.groupBy({
      by: ['categoryId'],
      where: {
        userId: session.user.id,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        amount: true,
      },
    })

    const categoryData = await Promise.all(
      categorySpending
        .filter((item) => item.categoryId !== null)
        .map(async (item) => {
          const category = await prisma.category.findUnique({
            where: { id: item.categoryId! },
            select: { name: true, color: true },
          })
          return {
            categoryId: item.categoryId,
            category: category,
            total: item._sum.amount || 0,
          }
        })
    )

    return NextResponse.json({
      period,
      startDate,
      endDate,
      totalExpenses,
      totalBudget,
      budgetProgress,
      recentExpenses: expenses,
      categorySpending: categoryData,
    })
  } catch (error) {
    console.error('Error fetching dashboard data:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}