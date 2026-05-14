import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// 删除分组（逻辑删除）
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const now = new Date()
    
    await db.$transaction([
      db.todo.updateMany({
        where: { groupId: id },
        data: { deletedAt: now }
      }),
      db.group.update({
        where: { id },
        data: { deletedAt: now }
      })
    ])
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('删除分组失败:', error)
    return NextResponse.json({ error: '删除分组失败' }, { status: 500 })
  }
}

// 更新分组
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, color, hidden } = body

    const data: Record<string, unknown> = {}
    if (name !== undefined) data.name = name.trim()
    if (color !== undefined) data.color = color
    if (hidden !== undefined) data.hidden = hidden

    const group = await db.group.update({
      where: { id },
      data
    })

    return NextResponse.json(group)
  } catch (error) {
    console.error('更新分组失败:', error)
    return NextResponse.json({ error: '更新分组失败' }, { status: 500 })
  }
}
