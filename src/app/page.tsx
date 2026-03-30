'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast } from 'sonner'
import {
  Plus,
  Trash2,
  FolderPlus,
  CheckCircle2,
  Circle,
  ListTodo,
  MoreVertical,
  Inbox,
  Maximize2,
  Pencil,
  Sun,
  Moon,
  Calendar,
  Clock,
  ChevronLeft,
  ChevronRight,
  History,
  Download,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'

interface Todo {
  id: string
  title: string
  completed: boolean
  groupId: string | null
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

interface Group {
  id: string
  name: string
  color: string
  year: number
  weekNumber: number
  createdAt: string
  updatedAt: string
  todos: Todo[]
}

interface WeekInfo {
  year: number
  weekNumber: number
}

interface AllWeek extends WeekInfo {}

const PRESET_COLORS = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#06b6d4',
  '#8b5cf6',
  '#ec4899',
  '#64748b',
]

function getWeekInfo(date: Date = new Date()): WeekInfo {
  const year = date.getFullYear();
  const jan1 = new Date(year, 0, 1);
  const day = jan1.getDay();
  const firstMonday = new Date(jan1);
  if (day > 1) {
    firstMonday.setDate(jan1.getDate() + (8 - day));
  } else if (day === 0) {
    firstMonday.setDate(jan1.getDate() + 1);
  }
  
  let weekNumber;
  if (date < firstMonday) {
    weekNumber = 1;
  } else {
    const diff = date.getTime() - firstMonday.getTime();
    weekNumber = Math.floor(diff / (7 * 24 * 60 * 60 * 1000)) + 1;
  }
  
  return { year, weekNumber };
}

function getWeekDateRange(year: number, weekNumber: number): string {
  const { weekStart, weekEnd } = getWeekStartAndEnd(year, weekNumber);
  const formatDate = (d: Date) => `${d.getMonth() + 1}月${d.getDate()}日`;
  return `${formatDate(weekStart)}-${formatDate(weekEnd)}`;
}

function getWeekStartAndEnd(year: number, weekNumber: number) {
  const jan1 = new Date(year, 0, 1);
  const day = jan1.getDay();
  const firstMonday = new Date(jan1);
  if (day > 1) {
    firstMonday.setDate(jan1.getDate() + (8 - day));
  } else if (day === 0) {
    firstMonday.setDate(jan1.getDate() + 1);
  }
  
  const weekStart = new Date(firstMonday);
  weekStart.setDate(firstMonday.getDate() + (weekNumber - 1) * 7);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  
  return { weekStart, weekEnd };
}

export default function Home() {
  const [groups, setGroups] = useState<Group[]>([])
  const [ungroupedTodos, setUngroupedTodos] = useState<Todo[]>([])
  const [weekInfo, setWeekInfo] = useState<WeekInfo>(getWeekInfo())
  const [allWeeks, setAllWeeks] = useState<AllWeek[]>([])
  const [loading, setLoading] = useState(true)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  
  const [addGroupOpen, setAddGroupOpen] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const [newGroupColor, setNewGroupColor] = useState(PRESET_COLORS[0])
  
  const [newTodoTitle, setNewTodoTitle] = useState('')
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null)
  const [addTodoDialogOpen, setAddTodoDialogOpen] = useState(false)
  
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null)
  const [editTodoOpen, setEditTodoOpen] = useState(false)
  const [editTodoTitle, setEditTodoTitle] = useState('')
  
  const [expandedCard, setExpandedCard] = useState<{id: string | null, name: string, color: string | null, todos: Todo[]} | null>(null)
  
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [editGroupName, setEditGroupName] = useState('')
  const [editGroupColor, setEditGroupColor] = useState('')
  const [editGroupOpen, setEditGroupOpen] = useState(false)

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null
    if (savedTheme) {
      setTheme(savedTheme)
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark')
    }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light')
  }

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const [groupsRes, ungroupedRes] = await Promise.all([
        fetch(`/api/history?year=${weekInfo.year}&week=${weekInfo.weekNumber}`),
        fetch('/api/todos/ungrouped')
      ])
      
      if (!groupsRes.ok || !ungroupedRes.ok) throw new Error('获取数据失败')
      
      const groupsData = await groupsRes.json()
      const ungroupedData = await ungroupedRes.json()
      
      setGroups(groupsData.groups || [])
      if (groupsData.weekInfo) {
        setWeekInfo(groupsData.weekInfo)
      }
      if (groupsData.allWeeks) {
        setAllWeeks(groupsData.allWeeks)
      }
      setUngroupedTodos(ungroupedData)
    } catch (error) {
      console.error('获取数据失败:', error)
      toast.error('获取数据失败')
    } finally {
      setLoading(false)
    }
  }, [weekInfo.year, weekInfo.weekNumber])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const goToPrevWeek = () => {
    const { weekStart } = getWeekStartAndEnd(weekInfo.year, weekInfo.weekNumber);
    const prevWeekDate = new Date(weekStart);
    prevWeekDate.setDate(prevWeekDate.getDate() - 7);
    setWeekInfo(getWeekInfo(prevWeekDate));
  }

  const goToNextWeek = () => {
    const { weekStart } = getWeekStartAndEnd(weekInfo.year, weekInfo.weekNumber);
    const nextWeekDate = new Date(weekStart);
    nextWeekDate.setDate(nextWeekDate.getDate() + 7);
    setWeekInfo(getWeekInfo(nextWeekDate));
  }

  const goToCurrentWeek = () => {
    setWeekInfo(getWeekInfo())
  }

  const selectWeek = (year: number, weekNumber: number) => {
    setWeekInfo({ year, weekNumber })
  }

  const handleExportWeeklyReport = async () => {
    try {
      const response = await fetch(`/api/export-weekly-report?year=${weekInfo.year}&week=${weekInfo.weekNumber}`)
      
      if (!response.ok) throw new Error('导出周报失败')
      
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      
      const contentDisposition = response.headers.get('Content-Disposition')
      let fileName = '周报.xlsx'
      if (contentDisposition) {
        const fileNameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
        if (fileNameMatch && fileNameMatch[1]) {
          fileName = decodeURIComponent(fileNameMatch[1].replace(/['"]/g, ''))
        }
      }
      a.download = fileName
      
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
      
      toast.success('周报导出成功')
    } catch (error) {
      console.error('导出周报失败:', error)
      toast.error('导出周报失败')
    }
  }

  const handleAddGroup = async () => {
    if (!newGroupName.trim()) {
      toast.error('请输入分组名称')
      return
    }

    try {
      const response = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: newGroupName, 
          color: newGroupColor,
          year: weekInfo.year,
          weekNumber: weekInfo.weekNumber
        }),
      })
      
      if (!response.ok) throw new Error('添加分组失败')
      
      const group = await response.json()
      setGroups(prev => [{ ...group, todos: [] }, ...prev])
      setNewGroupName('')
      setNewGroupColor(PRESET_COLORS[0])
      setAddGroupOpen(false)
      toast.success('分组添加成功')
    } catch (error) {
      console.error('添加分组失败:', error)
      toast.error('添加分组失败')
    }
  }

  const handleDeleteGroup = async (groupId: string) => {
    try {
      const response = await fetch(`/api/groups/${groupId}`, {
        method: 'DELETE',
      })
      
      if (!response.ok) throw new Error('删除分组失败')
      
      setGroups(prev => prev.filter(g => g.id !== groupId))
      toast.success('分组删除成功')
    } catch (error) {
      console.error('删除分组失败:', error)
      toast.error('删除分组失败')
    }
  }

  const handleEditGroup = async () => {
    if (!editingGroup || !editGroupName.trim()) {
      toast.error('请输入分组名称')
      return
    }

    try {
      const response = await fetch(`/api/groups/${editingGroup.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editGroupName, color: editGroupColor }),
      })
      
      if (!response.ok) throw new Error('更新分组失败')
      
      const updatedGroup = await response.json()
      setGroups(prev => prev.map(g => 
        g.id === editingGroup.id 
          ? { ...g, name: updatedGroup.name, color: updatedGroup.color }
          : g
      ))
      setEditingGroup(null)
      setEditGroupOpen(false)
      toast.success('分组更新成功')
    } catch (error) {
      console.error('更新分组失败:', error)
      toast.error('更新分组失败')
    }
  }

  const openEditGroupDialog = (group: Group) => {
    setEditingGroup(group)
    setEditGroupName(group.name)
    setEditGroupColor(group.color)
    setEditGroupOpen(true)
  }

  const openAddTodoDialog = (groupId: string | null) => {
    setActiveGroupId(groupId)
    setNewTodoTitle('')
    setAddTodoDialogOpen(true)
  }

  const handleAddTodo = async () => {
    if (!newTodoTitle.trim()) {
      toast.error('请输入待办内容')
      return
    }

    try {
      const response = await fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTodoTitle, groupId: activeGroupId }),
      })
      
      if (!response.ok) throw new Error('添加待办失败')
      
      const todo = await response.json()
      
      if (activeGroupId) {
        setGroups(prev => prev.map(g => 
          g.id === activeGroupId 
            ? { ...g, todos: [todo, ...g.todos] }
            : g
        ))
      } else {
        setUngroupedTodos(prev => [todo, ...prev])
      }
      
      setNewTodoTitle('')
      setActiveGroupId(null)
      setAddTodoDialogOpen(false)
      toast.success('待办添加成功')
    } catch (error) {
      console.error('添加待办失败:', error)
      toast.error('添加待办失败')
    }
  }

  const handleToggleTodo = async (todo: Todo, groupId: string | null) => {
    try {
      const response = await fetch(`/api/todos/${todo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !todo.completed }),
      })
      
      if (!response.ok) throw new Error('更新状态失败')
      
      const updatedTodo = await response.json()
      
      if (groupId) {
        setGroups(prev => prev.map(g => 
          g.id === groupId 
            ? { ...g, todos: g.todos.map(t => 
                t.id === todo.id ? updatedTodo : t
              )}
            : g
        ))
      } else {
        setUngroupedTodos(prev => prev.map(t => 
          t.id === todo.id ? updatedTodo : t
        ))
      }
    } catch (error) {
      console.error('更新状态失败:', error)
      toast.error('更新状态失败')
    }
  }

  const handleDeleteTodo = async (todoId: string, groupId: string | null) => {
    try {
      const response = await fetch(`/api/todos/${todoId}`, {
        method: 'DELETE',
      })
      
      if (!response.ok) throw new Error('删除待办失败')
      
      if (groupId) {
        setGroups(prev => prev.map(g => 
          g.id === groupId 
            ? { ...g, todos: g.todos.filter(t => t.id !== todoId) }
            : g
        ))
      } else {
        setUngroupedTodos(prev => prev.filter(t => t.id !== todoId))
      }
      toast.success('待办删除成功')
    } catch (error) {
      console.error('删除待办失败:', error)
      toast.error('删除待办失败')
    }
  }

  const handleEditTodo = async () => {
    if (!editingTodo || !editTodoTitle.trim()) {
      toast.error('请输入待办内容')
      return
    }

    try {
      const response = await fetch(`/api/todos/${editingTodo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editTodoTitle }),
      })
      
      if (!response.ok) throw new Error('更新待办失败')
      
      const updatedTodo = await response.json()
      
      if (editingTodo.groupId) {
        setGroups(prev => prev.map(g => 
          g.id === editingTodo.groupId 
            ? { ...g, todos: g.todos.map(t => 
                t.id === editingTodo.id ? updatedTodo : t
              )}
            : g
        ))
      } else {
        setUngroupedTodos(prev => prev.map(t => 
          t.id === editingTodo.id ? updatedTodo : t
        ))
      }
      
      setEditingTodo(null)
      setEditTodoOpen(false)
      toast.success('待办更新成功')
    } catch (error) {
      console.error('更新待办失败:', error)
      toast.error('更新待办失败')
    }
  }

  const totalTodos = groups.reduce((sum, g) => sum + g.todos.length, 0) + ungroupedTodos.length
  const completedTodos = groups.reduce((sum, g) => sum + g.todos.filter(t => t.completed).length, 0) + ungroupedTodos.filter(t => t.completed).length
  const progress = totalTodos > 0 ? Math.round((completedTodos / totalTodos) * 100) : 0

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    const year = date.getFullYear()
    const month = date.getMonth() + 1
    const day = date.getDay()
    const weekOfMonth = Math.ceil(date.getDate() / 7)
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const weekday = weekdays[day]
    return `${year}年${month}月第${weekOfMonth}周${weekday}`
  }

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }

  const renderTodoItem = (todo: Todo, groupId: string | null) => (
    <div
      key={todo.id}
      className={`group flex items-start gap-3 p-4 rounded-xl transition-all duration-200 ${
        todo.completed 
          ? 'bg-muted/30 dark:bg-muted/10' 
          : 'bg-background hover:shadow-md hover:scale-[1.01]'
      } border border-border/50`}
    >
      <Checkbox
        checked={todo.completed}
        onCheckedChange={() => handleToggleTodo(todo, groupId)}
        className="mt-0.5 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
      />
      <div className="flex-1 min-w-0">
        <span
          className={`block text-sm font-medium leading-relaxed ${
            todo.completed
              ? 'line-through text-muted-foreground'
              : 'text-foreground'
          }`}
        >
          {todo.title}
        </span>
        <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDate(todo.createdAt)}
          </span>
          {todo.completed && todo.completedAt && (
            <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
              <Clock className="w-3 h-3" />
              {formatDateTime(todo.completedAt)}
            </span>
          )}
        </div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
            <MoreVertical className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={() => {
              setEditingTodo(todo)
              setEditTodoTitle(todo.title)
              setEditTodoOpen(true)
            }}
          >
            编辑
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-destructive"
            onClick={() => handleDeleteTodo(todo.id, groupId)}
          >
            删除
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )

  const renderTodoList = (todos: Todo[], groupId: string | null) => {
    if (todos.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Circle className="w-12 h-12 mb-3 opacity-30" />
          <p className="text-sm font-medium">暂无待办事项</p>
          <p className="text-xs mt-1">点击右上角 + 添加新待办</p>
        </div>
      )
    }

    return (
      <ScrollArea className="h-[320px] pr-2">
        <div className="space-y-2">
          {todos.map((todo) => renderTodoItem(todo, groupId))}
        </div>
      </ScrollArea>
    )
  }

  const renderGroupCard = (group: Group | null, todos: Todo[]) => {
    const isUngrouped = group === null
    const completedCount = todos.filter(t => t.completed).length
    const totalCount = todos.length
    const cardProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

    return (
      <Card 
        key={isUngrouped ? 'ungrouped' : group.id} 
        className="group relative overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 bg-card border-border/50"
      >
        <div 
          className="absolute top-0 left-0 right-0 h-1 transition-all duration-300"
          style={{ 
            backgroundColor: isUngrouped ? '#6366f1' : group.color,
            opacity: 0.8
          }}
        />
        <CardHeader className="pb-3 pt-5">
          <div className="flex items-center justify-between">
            <div 
              className="flex items-center gap-3 cursor-pointer"
              onClick={() => setExpandedCard({
                id: isUngrouped ? null : group.id, 
                name: isUngrouped ? '未分组' : group.name, 
                color: isUngrouped ? null : group.color, 
                todos
              })}
            >
              <div className="flex items-center gap-2">
                {isUngrouped ? (
                  <Inbox className="w-5 h-5 text-primary" />
                ) : (
                  <div
                    className="w-4 h-4 rounded-full shadow-sm"
                    style={{ backgroundColor: group.color }}
                  />
                )}
                <CardTitle className="text-lg font-semibold">
                  {isUngrouped ? '未分组' : group.name}
                </CardTitle>
              </div>
              <Badge variant="secondary" className="font-normal">
                {completedCount}/{totalCount}
              </Badge>
              <Maximize2 className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="flex items-center gap-1">
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-9 w-9 rounded-full hover:bg-primary/10"
                onClick={() => openAddTodoDialog(isUngrouped ? null : group.id)}
              >
                <Plus className="w-5 h-5" />
              </Button>
              {!isUngrouped && (
                <>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-9 w-9 rounded-full hover:bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => openEditGroupDialog(group!)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-9 w-9 rounded-full hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>删除分组</AlertDialogTitle>
                        <AlertDialogDescription>
                          确定要删除分组「{group.name}」吗？该分组下的所有待办事项都会被删除，此操作无法撤销。
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>取消</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={() => handleDeleteGroup(group.id)}
                        >
                          删除
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
            </div>
          </div>
          {totalCount > 0 && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>完成进度</span>
                <span>{cardProgress}%</span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full rounded-full transition-all duration-500"
                  style={{ 
                    width: `${cardProgress}%`,
                    backgroundColor: isUngrouped ? '#6366f1' : group.color
                  }}
                />
              </div>
            </div>
          )}
        </CardHeader>
        <CardContent className="pt-0">
          {renderTodoList(todos, isUngrouped ? null : group.id)}
        </CardContent>
      </Card>
    )
  }

  const currentWeek = getWeekInfo()
  const isCurrentWeek = weekInfo.year === currentWeek.year && weekInfo.weekNumber === currentWeek.weekNumber

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 transition-colors duration-300">
      <header className="sticky top-0 z-10 border-b border-border/40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="p-3 bg-gradient-to-br from-primary to-primary/80 rounded-2xl shadow-lg shadow-primary/25">
                  <ListTodo className="w-6 h-6 text-primary-foreground" />
                </div>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white dark:border-slate-900" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                  待办清单
                </h1>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-sm text-muted-foreground font-medium">
                    {weekInfo.year}年第{weekInfo.weekNumber}周 ({getWeekDateRange(weekInfo.year, weekInfo.weekNumber)})
                  </p>
                  {!isCurrentWeek && (
                    <Badge variant="outline" className="text-xs">历史</Badge>
                  )}
                  <span className="text-muted-foreground">·</span>
                  <p className="text-sm text-muted-foreground">
                    共 {totalTodos} 项任务
                  </p>
                  {totalTodos > 0 && (
                    <Badge variant="outline" className="font-normal">
                      {progress}% 完成
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 mr-2">
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-9 w-9 rounded-full"
                  onClick={goToPrevWeek}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                {!isCurrentWeek && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="rounded-full text-xs"
                    onClick={goToCurrentWeek}
                  >
                    本周
                  </Button>
                )}
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-9 w-9 rounded-full"
                  onClick={goToNextWeek}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" className="rounded-full">
                    <History className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel>选择周</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {allWeeks.length > 0 ? (
                    allWeeks.map((w) => (
                      <DropdownMenuItem
                        key={`${w.year}-${w.weekNumber}`}
                        onClick={() => selectWeek(w.year, w.weekNumber)}
                        className={w.year === weekInfo.year && w.weekNumber === weekInfo.weekNumber ? 'bg-muted' : ''}
                      >
                        {w.year}年第{w.weekNumber}周 ({getWeekDateRange(w.year, w.weekNumber)})
                      </DropdownMenuItem>
                    ))
                  ) : (
                    <DropdownMenuItem disabled>暂无历史数据</DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              
              <Button 
                variant="outline" 
                size="icon" 
                className="rounded-full"
                onClick={handleExportWeeklyReport}
              >
                <Download className="w-4 h-4" />
              </Button>
              
              <Button 
                variant="ghost" 
                size="icon" 
                className="rounded-full"
                onClick={toggleTheme}
              >
                {theme === 'light' ? (
                  <Moon className="w-5 h-5" />
                ) : (
                  <Sun className="w-5 h-5" />
                )}
              </Button>
              
              <Dialog open={addGroupOpen} onOpenChange={setAddGroupOpen}>
                <DialogTrigger asChild>
                  <Button className="rounded-full shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all">
                    <FolderPlus className="w-4 h-4 mr-2" />
                    新建分组
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>新建分组</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label htmlFor="groupName">分组名称</Label>
                      <Input
                        id="groupName"
                        placeholder="输入分组名称..."
                        value={newGroupName}
                        onChange={(e) => setNewGroupName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddGroup()}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>选择颜色</Label>
                      <div className="flex flex-wrap gap-2">
                        {PRESET_COLORS.map((color) => (
                          <button
                            key={color}
                            type="button"
                            className={`w-8 h-8 rounded-full transition-all ${
                              newGroupColor === color ? 'ring-2 ring-offset-2 ring-primary scale-110' : ''
                            }`}
                            style={{ backgroundColor: color }}
                            onClick={() => setNewGroupColor(color)}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      将添加到 {weekInfo.year}年第{weekInfo.weekNumber}周 ({getWeekDateRange(weekInfo.year, weekInfo.weekNumber)})
                    </div>
                    <Button className="w-full" onClick={handleAddGroup}>
                      创建分组
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          
          {totalTodos > 0 && (
            <div className="mt-4">
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-primary to-primary/80 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="relative">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary/20"></div>
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent absolute top-0"></div>
            </div>
          </div>
        ) : totalTodos === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="p-6 bg-gradient-to-br from-primary/10 to-primary/5 rounded-3xl mb-6">
              <ListTodo className="w-16 h-16 text-primary" />
            </div>
            <h2 className="text-2xl font-bold mb-2">
              {isCurrentWeek ? '开始你的待办之旅' : `${weekInfo.year}年第${weekInfo.weekNumber}周 (${getWeekDateRange(weekInfo.year, weekInfo.weekNumber)})暂无数据`}
            </h2>
            <p className="text-muted-foreground mb-6 text-center max-w-md">
              {isCurrentWeek 
                ? '创建第一个分组来开始管理你的待办事项，让生活更有条理'
                : '切换到本周或选择其他有数据的周'}
            </p>
            {isCurrentWeek && (
              <Button size="lg" onClick={() => setAddGroupOpen(true)} className="rounded-full shadow-lg">
                <FolderPlus className="w-5 h-5 mr-2" />
                创建第一个分组
              </Button>
            )}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => renderGroupCard(group, group.todos))}
            {renderGroupCard(null, ungroupedTodos)}
          </div>
        )}
      </main>

      <footer className="border-t border-border/40 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="w-4 h-4 text-primary" />
            <span>专注于重要的事情</span>
          </div>
        </div>
      </footer>

      <Dialog open={addTodoDialogOpen} onOpenChange={setAddTodoDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              添加待办事项 {activeGroupId ? '' : '- 未分组'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="todoTitle">待办内容</Label>
              <Textarea
                id="todoTitle"
                placeholder="输入待办内容..."
                value={newTodoTitle}
                onChange={(e) => setNewTodoTitle(e.target.value)}
                className="min-h-[120px] text-base"
                autoFocus
              />
            </div>
            <Button className="w-full" onClick={handleAddTodo}>
              添加待办
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editTodoOpen} onOpenChange={setEditTodoOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑待办</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="editTodoTitle">待办内容</Label>
              <Textarea
                id="editTodoTitle"
                placeholder="输入待办内容..."
                value={editTodoTitle}
                onChange={(e) => setEditTodoTitle(e.target.value)}
                className="min-h-[120px] text-base"
              />
            </div>
            <Button className="w-full" onClick={handleEditTodo}>
              保存修改
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!expandedCard} onOpenChange={(open) => !open && setExpandedCard(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <div className="flex items-center gap-3">
              {expandedCard?.color ? (
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: expandedCard.color }}
                />
              ) : (
                <Inbox className="w-5 h-5 text-primary" />
              )}
              <DialogTitle className="text-xl">{expandedCard?.name}</DialogTitle>
              <Badge variant="secondary">
                {expandedCard?.todos.filter(t => t.completed).length}/{expandedCard?.todos.length}
              </Badge>
            </div>
          </DialogHeader>
          <div className="pt-4 overflow-auto max-h-[60vh]">
            {expandedCard && expandedCard.todos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Circle className="w-12 h-12 mb-3 opacity-30" />
                <p className="text-sm font-medium">暂无待办事项</p>
              </div>
            ) : (
              <div className="space-y-2">
                {expandedCard?.todos.map((todo) => renderTodoItem(todo, expandedCard?.id))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editGroupOpen} onOpenChange={setEditGroupOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑分组</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="editGroupName">分组名称</Label>
              <Input
                id="editGroupName"
                placeholder="输入分组名称..."
                value={editGroupName}
                onChange={(e) => setEditGroupName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleEditGroup()}
              />
            </div>
            <div className="space-y-2">
              <Label>选择颜色</Label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-8 h-8 rounded-full transition-all ${
                      editGroupColor === color ? 'ring-2 ring-offset-2 ring-primary scale-110' : ''
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setEditGroupColor(color)}
                  />
                ))}
              </div>
            </div>
            <Button className="w-full" onClick={handleEditGroup}>
              保存修改
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
