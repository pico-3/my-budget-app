'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import { Button } from './ui/button'
import { cn } from '@/lib/utils'
import {
  Home,
  DollarSign,
  BarChart3,
  LogOut,
  User,
  Plus
} from 'lucide-react'

const navigation = [
  { name: 'ホーム', href: '/', icon: Home },
  { name: '支出管理', href: '/expenses', icon: DollarSign },
  { name: 'レポート', href: '/reports', icon: BarChart3 },
]

interface NavigationProps {
  testMode?: boolean
  isDashboardMode?: boolean
  onDashboardToggle?: () => void
}

export default function Navigation({ testMode = false, isDashboardMode = false, onDashboardToggle }: NavigationProps) {
  const pathname = usePathname()
  const { data: session, status } = useSession()

  // テストモードでは常に表示
  if (!testMode) {
    if (status === 'loading') {
      return null
    }

    if (status === 'unauthenticated') {
      return null
    }
  }

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            {isDashboardMode ? (
              <button
                onClick={onDashboardToggle}
                className="font-bold text-xl text-blue-600 hover:text-blue-700 transition-colors"
              >
                🏦 予算管理アプリ
              </button>
            ) : (
              <Link href="/" className="font-bold text-xl text-blue-600">
                🏦 予算管理アプリ
              </Link>
            )}

            <div className="hidden md:flex space-x-4">
              {navigation.map((item) => {
                const isActive = pathname === item.href
                const isHome = item.href === '/'

                if (isHome && isDashboardMode) {
                  // ダッシュボードモード時はホームボタンをダッシュボード切り替えボタンに
                  return (
                    <button
                      key={item.name}
                      onClick={onDashboardToggle}
                      className={cn(
                        'flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors',
                        'bg-blue-100 text-blue-700'
                      )}
                    >
                      <item.icon className="h-4 w-4 mr-2" />
                      {item.name}
                    </button>
                  )
                }

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn(
                      'flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-blue-100 text-blue-700'
                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                    )}
                  >
                    <item.icon className="h-4 w-4 mr-2" />
                    {item.name}
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <Link href="/expenses">
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                支出追加
              </Button>
            </Link>

            {testMode ? (
              <div className="flex items-center space-x-2">
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  🧪 テストモード
                </span>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <User className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-700">
                  {session?.user?.name || session?.user?.email}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => signOut({ callbackUrl: '/' })}
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* モバイルナビゲーション */}
        <div className="md:hidden border-t border-gray-200">
          <div className="flex justify-around py-2">
            {navigation.map((item) => {
              const isActive = pathname === item.href
              const isHome = item.href === '/'

              if (isHome && isDashboardMode) {
                // モバイルでもダッシュボードモード時はホームボタンをダッシュボード切り替えボタンに
                return (
                  <button
                    key={item.name}
                    onClick={onDashboardToggle}
                    className={cn(
                      'flex flex-col items-center px-3 py-2 text-xs font-medium',
                      'text-blue-600'
                    )}
                  >
                    <item.icon className="h-5 w-5 mb-1" />
                    {item.name}
                  </button>
                )
              }

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    'flex flex-col items-center px-3 py-2 text-xs font-medium',
                    isActive
                      ? 'text-blue-600'
                      : 'text-gray-500'
                  )}
                >
                  <item.icon className="h-5 w-5 mb-1" />
                  {item.name}
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </nav>
  )
}