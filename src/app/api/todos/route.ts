import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// 创建新待办事项（支持批量：用换行分割多条）
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { title, groupId } = body

    if (!title || title.trim() === '') {
      return NextResponse.json({ error: '待办事项不能为空' }, { status: 400 })
    }

    // 按换行分割，过滤空行
    const titles = title.split('\n').map((t: string) => t.trim()).filter((t: string) => t !== '')

    if (titles.length === 0) {
      return NextResponse.json({ error: '待办事项不能为空' }, { status: 400 })
    }

    if (titles.length === 1) {
      const todo = await db.todo.create({
        data: {
          title: titles[0],
          groupId: groupId || null
        }
      })
      return NextResponse.json(todo)
    }

    // 批量创建
    const todos = await Promise.all(
      titles.map(t =>
        db.todo.create({
          data: {
            title: t,
            groupId: groupId || null
          }
        })
      )
    )

    return NextResponse.json(todos)
  } catch (error) {
    console.error('创建待办失败:', error)
    return NextResponse.json({ error: '创建待办失败' }, { status: 500 })
  }
}
