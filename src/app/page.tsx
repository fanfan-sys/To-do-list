'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import {
  Plus,
  FolderPlus,
  CheckCircle2,
  ListTodo,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  History,
  Download,
  Search,
  X,
  Eye,
  EyeOff,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'
import { GroupCard } from '@/components/GroupCard'
import { ExpandedCardDialog } from '@/components/ExpandedCardDialog'

interface Todo {
  id: string
  title: string
  completed: boolean
  pinned: boolean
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
  hidden: boolean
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
  const [isAddingTodo, setIsAddingTodo] = useState(false)
  
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null)
  const [editTodoOpen, setEditTodoOpen] = useState(false)
  const [editTodoTitle, setEditTodoTitle] = useState('')
  
  const [expandedCardId, setExpandedCardId] = useState<string | null | undefined>(undefined)
  
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [editGroupName, setEditGroupName] = useState('')
  const [editGroupColor, setEditGroupColor] = useState('')
  const [editGroupOpen, setEditGroupOpen] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
  const [showHidden, setShowHidden] = useState(false)
  const [ungroupedHidden, setUngroupedHidden] = useState(true)

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null
    if (savedTheme) {
      setTheme(savedTheme)
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark')
    }

    const savedUngroupedHidden = localStorage.getItem('ungroupedHidden')
    if (savedUngroupedHidden !== null) {
      setUngroupedHidden(savedUngroupedHidden === 'true')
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

  const handleDeleteGroup = useCallback(async (groupId: string) => {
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
  }, [])

  const handleEditGroup = useCallback(async () => {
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
  }, [editingGroup, editGroupName, editGroupColor])

  const handleToggleHidden = useCallback(async (groupId: string, currentHidden: boolean) => {
    try {
      const response = await fetch(`/api/groups/${groupId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hidden: !currentHidden }),
      })

      if (!response.ok) throw new Error('更新分组失败')

      const updatedGroup = await response.json()
      setGroups(prev => prev.map(g =>
        g.id === groupId ? { ...g, hidden: updatedGroup.hidden } : g
      ))
      toast.success(currentHidden ? '分组已显示' : '分组已隐藏')
    } catch (error) {
      console.error('更新分组失败:', error)
      toast.error('更新分组失败')
    }
  }, [])

  const openEditGroupDialog = useCallback((group: Group) => {
    setEditingGroup(group)
    setEditGroupName(group.name)
    setEditGroupColor(group.color)
    setEditGroupOpen(true)
  }, [])

  const openAddTodoDialog = useCallback((groupId: string | null) => {
    setActiveGroupId(groupId)
    setNewTodoTitle('')
    setAddTodoDialogOpen(true)
  }, [])

  const handleAddTodo = async () => {
    if (!newTodoTitle.trim()) {
      toast.error('请输入待办内容')
      return
    }

    if (isAddingTodo) {
      return
    }

    try {
      setIsAddingTodo(true)
      const response = await fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTodoTitle, groupId: activeGroupId }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || '添加待办失败')
      }

      const result = await response.json()
      const newTodos: Todo[] = Array.isArray(result) ? result : [result]

      if (activeGroupId) {
        setGroups(prev => prev.map(g =>
          g.id === activeGroupId
            ? { ...g, todos: [...newTodos.reverse(), ...g.todos] }
            : g
        ))
      } else {
        setUngroupedTodos(prev => [...newTodos.reverse(), ...prev])
      }

      setNewTodoTitle('')
      setActiveGroupId(null)
      setAddTodoDialogOpen(false)
      toast.success(`成功添加 ${newTodos.length} 条待办`)
    } catch (error) {
      console.error('添加待办失败:', error)
      toast.error('添加待办失败')
    } finally {
      setIsAddingTodo(false)
    }
  }

  const handleToggleTodo = useCallback(async (todo: Todo, groupId: string | null) => {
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
  }, [])

  const handleDeleteTodo = useCallback(async (todoId: string, groupId: string | null) => {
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
  }, [])

  const handleCompleteAllTodos = useCallback(async (groupId: string | null) => {
    try {
      const todos = groupId
        ? groups.find(g => g.id === groupId)?.todos || []
        : ungroupedTodos

      const uncompletedTodos = todos.filter(t => !t.completed)

      if (uncompletedTodos.length === 0) {
        toast.info('所有待办已完成')
        return
      }

      const results = await Promise.all(
        uncompletedTodos.map(todo =>
          fetch(`/api/todos/${todo.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed: true }),
          }).then(res => {
            if (!res.ok) throw new Error('更新状态失败')
            return res.json()
          })
        )
      )

      const updatedMap = new Map(results.map((t: Todo) => [t.id, t]))

      if (groupId) {
        setGroups(prev => prev.map(g =>
          g.id === groupId
            ? { ...g, todos: g.todos.map(t => updatedMap.get(t.id) || t) }
            : g
        ))
      } else {
        setUngroupedTodos(prev => prev.map(t => updatedMap.get(t.id) || t))
      }

      toast.success(`已完成 ${uncompletedTodos.length} 项待办`)
    } catch (error) {
      console.error('批量完成失败:', error)
      toast.error('批量完成失败')
    }
  }, [groups, ungroupedTodos])

  const handleEditTodo = useCallback(async () => {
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
  }, [editingTodo, editTodoTitle])

  const handlePinTodo = useCallback(async (todo: Todo, groupId: string | null) => {
    try {
      const response = await fetch(`/api/todos/${todo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinned: !todo.pinned }),
      })

      if (!response.ok) throw new Error('更新置顶失败')

      const updatedTodo = await response.json()

      if (groupId) {
        setGroups(prev => prev.map(g =>
          g.id === groupId
            ? { ...g, todos: g.todos.map(t => t.id === todo.id ? updatedTodo : t) }
            : g
        ))
      } else {
        setUngroupedTodos(prev => prev.map(t => t.id === todo.id ? updatedTodo : t))
      }

    } catch (error) {
      console.error('更新置顶失败:', error)
      toast.error('更新置顶失败')
    }
  }, [])

  const handleEditTodoOpen = useCallback((todo: Todo) => {
    setEditingTodo(todo)
    setEditTodoTitle(todo.title)
    setEditTodoOpen(true)
  }, [])

  const handleExpandCard = useCallback((id: string | null) => {
    setExpandedCardId(id)
  }, [])

  const handleCloseExpandedCard = useCallback(() => {
    setExpandedCardId(undefined)
  }, [])

  const totalTodos = useMemo(() =>
    groups.reduce((sum, g) => sum + g.todos.length, 0) + ungroupedTodos.length,
    [groups, ungroupedTodos]
  )
  const completedTodos = useMemo(() =>
    groups.reduce((sum, g) => sum + g.todos.filter(t => t.completed).length, 0) + ungroupedTodos.filter(t => t.completed).length,
    [groups, ungroupedTodos]
  )
  const progress = useMemo(() =>
    totalTodos > 0 ? Math.round((completedTodos / totalTodos) * 100) : 0,
    [totalTodos, completedTodos]
  )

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
                variant={showHidden ? "default" : "outline"}
                size="icon"
                className="rounded-full"
                onClick={() => setShowHidden(!showHidden)}
                title={showHidden ? '隐藏已隐藏的卡片' : '显示已隐藏的卡片'}
              >
                {showHidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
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

          <div className="mt-3 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="搜索待办事项..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-9 rounded-full bg-muted/50 border-border/50 focus-visible:bg-background"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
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
            {searchQuery.trim() ? (() => {
              const q = searchQuery.trim().toLowerCase()
              const filteredGroups = groups
                .filter(g => showHidden ? g.hidden : !g.hidden)
                .map(g => ({ ...g, todos: g.todos.filter(t => t.title.toLowerCase().includes(q)) }))
                .filter(g => g.todos.length > 0)
              const filteredUngrouped = ungroupedTodos.filter(t => t.title.toLowerCase().includes(q))
              const totalMatches = filteredGroups.reduce((s, g) => s + g.todos.length, 0) + filteredUngrouped.length
              return totalMatches === 0 ? (
                <div className="col-span-full flex flex-col items-center justify-center py-20 text-muted-foreground">
                  <Search className="w-12 h-12 mb-3 opacity-30" />
                  <p className="text-base font-medium">未找到匹配的待办事项</p>
                  <p className="text-sm mt-1">试试其他关键词</p>
                </div>
              ) : (
                <>
                  {filteredGroups.map((group) => (
                    <GroupCard
                      key={group.id}
                      group={group}
                      todos={group.todos}
                      searchQuery={searchQuery}
                      ungroupedHidden={ungroupedHidden}
                      isHidden={false}
                      onToggleTodo={handleToggleTodo}
                      onEditTodo={handleEditTodoOpen}
                      onPinTodo={handlePinTodo}
                      onDeleteTodo={handleDeleteTodo}
                      onCompleteAll={handleCompleteAllTodos}
                      onAddTodo={openAddTodoDialog}
                      onExpand={handleExpandCard}
                      onToggleHidden={(id) => {
                        const g = groups.find(gr => gr.id === id)
                        if (g) handleToggleHidden(id, g.hidden)
                      }}
                      onEditGroup={openEditGroupDialog}
                      onDeleteGroup={handleDeleteGroup}
                      onToggleUngroupedHidden={() => {
                        const newHidden = !ungroupedHidden
                        setUngroupedHidden(newHidden)
                        localStorage.setItem('ungroupedHidden', String(newHidden))
                      }}
                    />
                  ))}
                  {filteredUngrouped.length > 0 && !ungroupedHidden && (
                    <GroupCard
                      key="ungrouped"
                      group={null}
                      todos={filteredUngrouped}
                      searchQuery={searchQuery}
                      ungroupedHidden={ungroupedHidden}
                      isHidden={false}
                      onToggleTodo={handleToggleTodo}
                      onEditTodo={handleEditTodoOpen}
                      onPinTodo={handlePinTodo}
                      onDeleteTodo={handleDeleteTodo}
                      onCompleteAll={handleCompleteAllTodos}
                      onAddTodo={openAddTodoDialog}
                      onExpand={handleExpandCard}
                      onToggleHidden={() => {}}
                      onEditGroup={() => {}}
                      onDeleteGroup={() => {}}
                      onToggleUngroupedHidden={() => {
                        const newHidden = !ungroupedHidden
                        setUngroupedHidden(newHidden)
                        localStorage.setItem('ungroupedHidden', String(newHidden))
                      }}
                    />
                  )}
                </>
              )
            })() : (
              <>
                {groups.filter(g => showHidden ? g.hidden : !g.hidden).map((group) => (
                  <GroupCard
                    key={group.id}
                    group={group}
                    todos={group.todos}
                    searchQuery={searchQuery}
                    ungroupedHidden={ungroupedHidden}
                    isHidden={group.hidden}
                    onToggleTodo={handleToggleTodo}
                    onEditTodo={handleEditTodoOpen}
                    onPinTodo={handlePinTodo}
                    onDeleteTodo={handleDeleteTodo}
                    onCompleteAll={handleCompleteAllTodos}
                    onAddTodo={openAddTodoDialog}
                    onExpand={handleExpandCard}
                    onToggleHidden={(id) => handleToggleHidden(id, group.hidden)}
                    onEditGroup={openEditGroupDialog}
                    onDeleteGroup={handleDeleteGroup}
                    onToggleUngroupedHidden={() => {
                      const newHidden = !ungroupedHidden
                      setUngroupedHidden(newHidden)
                      localStorage.setItem('ungroupedHidden', String(newHidden))
                    }}
                  />
                ))}
                {showHidden ? (ungroupedHidden && (
                  <GroupCard
                    key="ungrouped"
                    group={null}
                    todos={ungroupedTodos}
                    searchQuery={searchQuery}
                    ungroupedHidden={ungroupedHidden}
                    isHidden={false}
                    onToggleTodo={handleToggleTodo}
                    onEditTodo={handleEditTodoOpen}
                    onPinTodo={handlePinTodo}
                    onDeleteTodo={handleDeleteTodo}
                    onCompleteAll={handleCompleteAllTodos}
                    onAddTodo={openAddTodoDialog}
                    onExpand={handleExpandCard}
                    onToggleHidden={() => {}}
                    onEditGroup={() => {}}
                    onDeleteGroup={() => {}}
                    onToggleUngroupedHidden={() => {
                      const newHidden = !ungroupedHidden
                      setUngroupedHidden(newHidden)
                      localStorage.setItem('ungroupedHidden', String(newHidden))
                    }}
                  />
                )) : (!ungroupedHidden && (
                  <GroupCard
                    key="ungrouped"
                    group={null}
                    todos={ungroupedTodos}
                    searchQuery={searchQuery}
                    ungroupedHidden={ungroupedHidden}
                    isHidden={false}
                    onToggleTodo={handleToggleTodo}
                    onEditTodo={handleEditTodoOpen}
                    onPinTodo={handlePinTodo}
                    onDeleteTodo={handleDeleteTodo}
                    onCompleteAll={handleCompleteAllTodos}
                    onAddTodo={openAddTodoDialog}
                    onExpand={handleExpandCard}
                    onToggleHidden={() => {}}
                    onEditGroup={() => {}}
                    onDeleteGroup={() => {}}
                    onToggleUngroupedHidden={() => {
                      const newHidden = !ungroupedHidden
                      setUngroupedHidden(newHidden)
                      localStorage.setItem('ungroupedHidden', String(newHidden))
                    }}
                  />
                ))}
              </>
            )}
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
        <DialogContent className="sm:max-w-2xl" style={{ maxWidth: '672px' }}>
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
                placeholder="输入待办内容，每行一条可批量添加..."
                value={newTodoTitle}
                onChange={(e) => setNewTodoTitle(e.target.value)}
                className="min-h-[120px] text-base resize-y"
                style={{ wordBreak: 'break-all', whiteSpace: 'pre-wrap', overflowWrap: 'break-word' }}
                autoFocus
              />
              <p className="text-xs text-muted-foreground">支持多行输入，每行将创建一条待办事项</p>
            </div>
            <Button className="w-full" onClick={handleAddTodo} disabled={isAddingTodo}>
              {isAddingTodo ? '添加中...' : '添加待办'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editTodoOpen} onOpenChange={setEditTodoOpen}>
        <DialogContent className="sm:max-w-2xl" style={{ maxWidth: '672px' }}>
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
                className="min-h-[120px] text-base resize-y"
                style={{ wordBreak: 'break-all', whiteSpace: 'pre-wrap', overflowWrap: 'break-word' }}
                autoFocus
              />
            </div>
            <Button className="w-full" onClick={handleEditTodo}>
              保存修改
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ExpandedCardDialog
        expandedId={expandedCardId}
        groups={groups}
        ungroupedTodos={ungroupedTodos}
        searchQuery={searchQuery}
        onClose={handleCloseExpandedCard}
        onToggleTodo={handleToggleTodo}
        onEditTodo={handleEditTodoOpen}
        onPinTodo={handlePinTodo}
        onDeleteTodo={handleDeleteTodo}
        onAddTodo={openAddTodoDialog}
        onGroupNameChange={(groupId, name, color) => {
          setGroups(prev => prev.map(g =>
            g.id === groupId ? { ...g, name, color: color || g.color } : g
          ))
        }}
      />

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
