import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// 创建新待办事项
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { title, groupId } = body
    
    if (!title || title.trim() === '') {
      return NextResponse.json({ error: '待办事项不能为空' }, { status: 400 })
    }
    
    const todo = await db.todo.create({
      data: {
        title: title.trim(),
        groupId: groupId || null
      }
    })
    
    return NextResponse.json(todo)
  } catch (error) {
    console.error('创建待办失败:', error)
    return NextResponse.json({ error: '创建待办失败' }, { status: 500 })
  }
}
