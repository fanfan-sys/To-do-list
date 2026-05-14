'use client'

import React, { memo, useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Circle, Plus, Inbox } from 'lucide-react'
import { TodoItem } from './TodoItem'
import { toast } from 'sonner'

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

interface ExpandedCardDialogProps {
  expandedId: string | null | undefined
  groups: Group[]
  ungroupedTodos: Todo[]
  searchQuery: string
  onClose: () => void
  onToggleTodo: (todo: Todo, groupId: string | null) => void
  onEditTodo: (todo: Todo) => void
  onPinTodo: (todo: Todo, groupId: string | null) => void
  onDeleteTodo: (todoId: string, groupId: string | null) => void
  onAddTodo: (groupId: string | null) => void
  onGroupNameChange: (groupId: string, name: string, color: string | null) => void
}

export const ExpandedCardDialog = memo(function ExpandedCardDialog({
  expandedId,
  groups,
  ungroupedTodos,
  searchQuery,
  onClose,
  onToggleTodo,
  onEditTodo,
  onPinTodo,
  onDeleteTodo,
  onAddTodo,
  onGroupNameChange,
}: ExpandedCardDialogProps) {
  // Derive data from groups/ungroupedTodos instead of storing a separate copy
  const isUngrouped = expandedId === null
  const group = !isUngrouped ? groups.find(g => g.id === expandedId) : undefined
  const name = isUngrouped ? '未分组' : group?.name || ''
  const color = isUngrouped ? null : group?.color || null
  const todos = isUngrouped ? ungroupedTodos : group?.todos || []

  const [editName, setEditName] = useState(name)

  // Sync editName when expandedId changes
  useEffect(() => {
    setEditName(name)
  }, [name])

  if (expandedId === undefined) return null

  const handleBlur = async () => {
    if (expandedId && editName && editName !== name) {
      try {
        const response = await fetch(`/api/groups/${expandedId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: editName, color }),
        })
        if (response.ok) {
          const updatedGroup = await response.json()
          onGroupNameChange(expandedId, updatedGroup.name, color)
          toast.success('分组名称已更新')
        }
      } catch (error) {
        console.error('更新分组名称失败:', error)
      }
    }
  }

  return (
    <Dialog open={expandedId !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh]" style={{ maxWidth: '1152px' }}>
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {color ? (
                <div className="w-5 h-5 rounded-full" style={{ backgroundColor: color }} />
              ) : (
                <Inbox className="w-6 h-6 text-primary" />
              )}
              <DialogTitle className="sr-only">{editName || '分组详情'}</DialogTitle>
              {isUngrouped ? (
                <span className="text-2xl font-semibold">{editName}</span>
              ) : (
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onBlur={handleBlur}
                  className="text-2xl font-semibold border-none bg-transparent p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              )}
              <Badge variant="secondary" className="text-sm">
                {todos.filter(t => t.completed).length}/{todos.length}
              </Badge>
            </div>
            {expandedId && (
              <Button
                size="icon"
                className="mr-8"
                onClick={() => onAddTodo(expandedId)}
              >
                <Plus className="w-4 h-4" />
              </Button>
            )}
          </div>
        </DialogHeader>
        <div className="pt-6 overflow-auto max-h-[70vh]">
          {todos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Circle className="w-16 h-16 mb-4 opacity-30" />
              <p className="text-base font-medium">暂无待办事项</p>
              {expandedId && (
                <Button size="sm" className="mt-4" onClick={() => onAddTodo(expandedId)}>
                  <Plus className="w-4 h-4 mr-2" />
                  添加第一个待办
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {todos.map((todo) => (
                <TodoItem
                  key={todo.id}
                  todo={todo}
                  groupId={expandedId}
                  searchQuery={searchQuery}
                  onToggle={onToggleTodo}
                  onEdit={onEditTodo}
                  onPin={onPinTodo}
                  onDelete={onDeleteTodo}
                />
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
})
