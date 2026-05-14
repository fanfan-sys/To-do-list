'use client'

import { memo } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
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
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Maximize2,
  Pencil,
  Eye,
  EyeOff,
  Inbox,
} from 'lucide-react'
import { TodoItem } from './TodoItem'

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

function sortTodos(todos: Todo[]) {
  return [...todos].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

interface GroupCardProps {
  group: Group | null
  todos: Todo[]
  searchQuery: string
  ungroupedHidden: boolean
  isHidden: boolean
  onToggleTodo: (todo: Todo, groupId: string | null) => void
  onEditTodo: (todo: Todo) => void
  onPinTodo: (todo: Todo, groupId: string | null) => void
  onDeleteTodo: (todoId: string, groupId: string | null) => void
  onCompleteAll: (groupId: string | null) => void
  onAddTodo: (groupId: string | null) => void
  onExpand: (id: string | null) => void
  onToggleHidden: (groupId: string) => void
  onEditGroup: (group: Group) => void
  onDeleteGroup: (groupId: string) => void
  onToggleUngroupedHidden: () => void
}

export const GroupCard = memo(function GroupCard({
  group,
  todos,
  searchQuery,
  ungroupedHidden,
  isHidden,
  onToggleTodo,
  onEditTodo,
  onPinTodo,
  onDeleteTodo,
  onCompleteAll,
  onAddTodo,
  onExpand,
  onToggleHidden,
  onEditGroup,
  onDeleteGroup,
  onToggleUngroupedHidden,
}: GroupCardProps) {
  const isUngrouped = group === null
  const completedCount = todos.filter(t => t.completed).length
  const totalCount = todos.length
  const cardProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
  const groupId = isUngrouped ? null : group!.id
  const allDone = completedCount === totalCount && totalCount > 0

  const todoList = (
    <ScrollArea className="h-[320px] pr-2">
      <div className="space-y-2">
        {sortTodos(todos).map((todo) => (
          <TodoItem
            key={todo.id}
            todo={todo}
            groupId={groupId}
            searchQuery={searchQuery}
            onToggle={onToggleTodo}
            onEdit={onEditTodo}
            onPin={onPinTodo}
            onDelete={onDeleteTodo}
          />
        ))}
      </div>
    </ScrollArea>
  )

  const emptyState = (
    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
      <Circle className="w-12 h-12 mb-3 opacity-30" />
      <p className="text-sm font-medium">暂无待办事项</p>
      <p className="text-xs mt-1">点击右上角 + 添加新待办</p>
    </div>
  )

  return (
    <Card
      className={`group relative overflow-hidden transition-all duration-300 hover:shadow-xl bg-card border-border/50 ${isHidden ? 'opacity-60' : ''}`}
    >
      <div
        className="absolute top-0 left-0 right-0 h-1 transition-all duration-300"
        style={{
          backgroundColor: isUngrouped ? '#6366f1' : group!.color,
          opacity: 0.8
        }}
      />
      <CardHeader className="pb-3 pt-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-8 rounded-full hover:bg-green-500/10 ${allDone ? 'text-green-600' : 'text-muted-foreground'}`}
              onClick={(e) => {
                e.stopPropagation()
                onCompleteAll(groupId)
              }}
              title={allDone ? '全部已完成' : '全部完成'}
            >
              <CheckCircle2 className="w-4 h-4" />
            </Button>
            <div
              className="flex items-center gap-3 cursor-pointer"
              onClick={() => onExpand(groupId)}
            >
              <div className="flex items-center gap-2">
                {isUngrouped ? (
                  <Inbox className="w-5 h-5 text-primary" />
                ) : (
                  <div
                    className="w-4 h-4 rounded-full shadow-sm"
                    style={{ backgroundColor: group!.color }}
                  />
                )}
                <CardTitle className="text-lg font-semibold">
                  {isUngrouped ? '未分组' : group!.name}
                </CardTitle>
              </div>
              <Badge variant="secondary" className="font-normal">
                {completedCount}/{totalCount}
              </Badge>
              <Maximize2 className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-full hover:bg-primary/10"
              onClick={() => onAddTodo(groupId)}
            >
              <Plus className="w-5 h-5" />
            </Button>
            {isUngrouped ? (
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full hover:bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={onToggleUngroupedHidden}
                title={ungroupedHidden ? '显示未分组' : '隐藏未分组'}
              >
                {ungroupedHidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full hover:bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => onToggleHidden(group!.id)}
                  title={group!.hidden ? '显示分组' : '隐藏分组'}
                >
                  {group!.hidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full hover:bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => onEditGroup(group!)}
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
                        确定要删除分组「{group!.name}」吗？该分组下的所有待办事项都会被删除，此操作无法撤销。
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>取消</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        onClick={() => onDeleteGroup(group!.id)}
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
                  backgroundColor: isUngrouped ? '#6366f1' : group!.color
                }}
              />
            </div>
          </div>
        )}
      </CardHeader>
      <CardContent className="pt-0">
        {todos.length === 0 ? emptyState : todoList}
      </CardContent>
    </Card>
  )
})
