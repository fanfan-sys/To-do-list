import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// 更新待办事项
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { title, completed, pinned } = body
    
    // 首先获取当前待办
    const currentTodo = await db.todo.findUnique({
      where: { id },
      include: { group: true }
    })
    
    if (!currentTodo) {
      return NextResponse.json({ error: '待办不存在' }, { status: 404 })
    }
    
    let allTodos: any[] = []
    
    if (currentTodo.groupId && currentTodo.group) {
      // 有分组的待办：找到所有相同名称的分组，然后找到所有这些分组下相同标题的待办
      const allSameNameGroups = await db.group.findMany({
        where: {
          name: currentTodo.group.name,
          deletedAt: null
        }
      })
      
      const groupIds = allSameNameGroups.map(g => g.id)
      
      allTodos = await db.todo.findMany({
        where: {
          title: currentTodo.title,
          groupId: { in: groupIds },
          deletedAt: null
        }
      })
    } else {
      // 未分组的待办：找到所有未分组的相同标题的待办
      allTodos = await db.todo.findMany({
        where: {
          title: currentTodo.title,
          groupId: null,
          deletedAt: null
        }
      })
    }
    
    // 更新所有相同的待办
    const todoIds = allTodos.map(t => t.id)
    const updateData: any = {}
    if (title !== undefined) updateData.title = title.trim()
    if (completed !== undefined) {
      updateData.completed = completed
      updateData.completedAt = completed ? new Date() : null
    }
    if (pinned !== undefined) updateData.pinned = pinned

    if (Object.keys(updateData).length > 0) {
      await db.todo.updateMany({
        where: { id: { in: todoIds } },
        data: updateData
      })
    }
    
    // 返回更新后的待办
    const updatedTodo = await db.todo.findUnique({
      where: { id }
    })
    
    return NextResponse.json(updatedTodo)
  } catch (error) {
    console.error('更新待办失败:', error)
    return NextResponse.json({ error: '更新待办失败' }, { status: 500 })
  }
}

// 删除待办事项（逻辑删除）
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    // 首先获取当前待办
    const currentTodo = await db.todo.findUnique({
      where: { id },
      include: { group: true }
    })
    
    if (!currentTodo) {
      return NextResponse.json({ error: '待办不存在' }, { status: 404 })
    }
    
    let allTodos: any[] = []
    
    if (currentTodo.groupId && currentTodo.group) {
      // 有分组的待办：找到所有相同名称的分组，然后找到所有这些分组下相同标题的待办
      const allSameNameGroups = await db.group.findMany({
        where: {
          name: currentTodo.group.name,
          deletedAt: null
        }
      })
      
      const groupIds = allSameNameGroups.map(g => g.id)
      
      allTodos = await db.todo.findMany({
        where: {
          title: currentTodo.title,
          groupId: { in: groupIds },
          deletedAt: null
        }
      })
    } else {
      // 未分组的待办：找到所有未分组的相同标题的待办
      allTodos = await db.todo.findMany({
        where: {
          title: currentTodo.title,
          groupId: null,
          deletedAt: null
        }
      })
    }
    
    // 删除所有相同的待办
    const todoIds = allTodos.map(t => t.id)
    await db.todo.updateMany({
      where: { id: { in: todoIds } },
      data: { deletedAt: new Date() }
    })
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('删除待办失败:', error)
    return NextResponse.json({ error: '删除待办失败' }, { status: 500 })
  }
}
