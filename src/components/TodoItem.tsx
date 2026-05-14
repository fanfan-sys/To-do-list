'use client'

import { memo } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Calendar, Clock, MoreVertical, Pin, PinOff } from 'lucide-react'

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

function formatDate(dateStr: string) {
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDay()
  const weekOfMonth = Math.ceil(date.getDate() / 7)
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const weekday = weekdays[day]
  return `${year}年${month}月第${weekOfMonth}周${weekday}`
}

function formatDateTime(dateStr: string) {
  const date = new Date(dateStr)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function highlightText(text: string, query: string) {
  if (!query.trim()) return <span>{text}</span>
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'))
  return (
    <span>
      {parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase()
          ? <mark key={i} className="bg-yellow-200 dark:bg-yellow-800 rounded px-0.5">{part}</mark>
          : part
      )}
    </span>
  )
}

interface TodoItemProps {
  todo: Todo
  groupId: string | null
  searchQuery: string
  onToggle: (todo: Todo, groupId: string | null) => void
  onEdit: (todo: Todo) => void
  onPin: (todo: Todo, groupId: string | null) => void
  onDelete: (todoId: string, groupId: string | null) => void
}

export const TodoItem = memo(function TodoItem({
  todo,
  groupId,
  searchQuery,
  onToggle,
  onEdit,
  onPin,
  onDelete,
}: TodoItemProps) {
  return (
    <div
      className={`group flex items-start gap-3 p-4 rounded-xl transition-all duration-200 cursor-pointer border ${
        todo.completed
          ? 'bg-green-50/50 dark:bg-green-950/20 border-green-200/60 dark:border-green-800/40'
          : todo.pinned
            ? 'bg-red-50/70 dark:bg-red-950/30 border-red-300/70 dark:border-red-700/50 shadow-sm'
            : 'bg-red-50/30 dark:bg-red-950/10 border-red-200/50 dark:border-red-800/30 hover:shadow-md'
      }`}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('[role="checkbox"]')) return
        onToggle(todo, groupId)
      }}
    >
      <Checkbox
        checked={todo.completed}
        onCheckedChange={() => onToggle(todo, groupId)}
        className={`mt-0.5 ${todo.completed ? 'data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500' : 'border-red-400 dark:border-red-600'}`}
      />
      <div className="flex-1 min-w-0">
        <span
          className={`block text-sm font-medium leading-relaxed cursor-text ${
            todo.completed
              ? 'line-through text-green-600/70 dark:text-green-400/70'
              : 'text-red-700 dark:text-red-300'
          }`}
          onClick={(e) => {
            e.stopPropagation()
            onEdit(todo)
          }}
        >
          {todo.pinned && !todo.completed && (
            <Pin className="inline w-3 h-3 mr-1 text-red-500 dark:text-red-400" />
          )}
          {highlightText(todo.title, searchQuery)}
        </span>
        <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDate(todo.createdAt)}
          </span>
          {todo.completed && (
            <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
              <Clock className="w-3 h-3" />
              {formatDateTime(todo.completedAt || todo.updatedAt)}
            </span>
          )}
        </div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
            <MoreVertical className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation()
              onPin(todo, groupId)
            }}
          >
            {todo.pinned ? (
              <><PinOff className="w-4 h-4 mr-2" />取消置顶</>
            ) : (
              <><Pin className="w-4 h-4 mr-2" />置顶</>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation()
              onEdit(todo)
            }}
          >
            编辑
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-destructive"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(todo.id, groupId)
            }}
          >
            删除
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
})
