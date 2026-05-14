import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const todos = await db.todo.findMany({
      where: {
        groupId: null,
        deletedAt: null
      },
      orderBy: { createdAt: 'desc' }
    })
    return NextResponse.json(todos, {
      headers: { 'Cache-Control': 'private, max-age=30, stale-while-revalidate=60' }
    })
  } catch (error) {
    console.error('获取未分组待办失败:', error)
    return NextResponse.json({ error: '获取未分组待办失败' }, { status: 500 })
  }
}
