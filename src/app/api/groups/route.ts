import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

function getWeekInfo(date: Date = new Date()) {
  const year = date.getFullYear()
  const start = new Date(year, 0, 1)
  const diff = date.getTime() - start.getTime()
  const oneWeek = 604800000
  const weekNumber = Math.ceil((diff + start.getDay() * 86400000) / oneWeek)
  return { year, weekNumber }
}

function getLastWeekInfo() {
  const now = new Date()
  const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  return getWeekInfo(lastWeek)
}

async function copyLastWeekGroupsToCurrentWeek() {
  const currentWeek = getWeekInfo()
  const lastWeek = getLastWeekInfo()

  const lastWeekGroups = await db.group.findMany({
    where: {
      year: lastWeek.year,
      weekNumber: lastWeek.weekNumber,
      deletedAt: null
    }
  })

  if (lastWeekGroups.length === 0) return

  const lastWeekGroupNames = lastWeekGroups.map(g => g.name)

  // 一次性查询当前周已存在的分组
  const existingGroups = await db.group.findMany({
    where: {
      name: { in: lastWeekGroupNames },
      year: currentWeek.year,
      weekNumber: currentWeek.weekNumber,
      deletedAt: null
    },
    select: { name: true }
  })
  const existingNames = new Set(existingGroups.map(g => g.name))

  // 批量创建不存在的分组
  const groupsToCreate = lastWeekGroups
    .filter(g => !existingNames.has(g.name))
    .map(g => ({
      name: g.name,
      color: g.color,
      hidden: g.hidden,
      year: currentWeek.year,
      weekNumber: currentWeek.weekNumber
    }))

  if (groupsToCreate.length > 0) {
    await db.group.createMany({ data: groupsToCreate })
  }
}

export async function GET() {
  try {
    await copyLastWeekGroupsToCurrentWeek()
    
    const currentWeek = getWeekInfo()
    
    const groups = await db.group.findMany({
      where: {
        year: currentWeek.year,
        weekNumber: currentWeek.weekNumber,
        deletedAt: null
      },
      include: {
        todos: {
          where: {
            deletedAt: null
          },
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    })
    
    return NextResponse.json({
      groups,
      weekInfo: currentWeek
    }, {
      headers: { 'Cache-Control': 'private, max-age=30, stale-while-revalidate=60' }
    })
  } catch (error) {
    console.error('获取分组失败:', error)
    return NextResponse.json({ error: '获取分组失败' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, color, year, weekNumber } = body
    
    if (!name || name.trim() === '') {
      return NextResponse.json({ error: '分组名称不能为空' }, { status: 400 })
    }
    
    const weekInfo = year && weekNumber 
      ? { year, weekNumber } 
      : getWeekInfo()
    
    const group = await db.group.create({
      data: {
        name: name.trim(),
        color: color || '#6366f1',
        year: weekInfo.year,
        weekNumber: weekInfo.weekNumber
      }
    })
    
    return NextResponse.json(group)
  } catch (error) {
    console.error('创建分组失败:', error)
    return NextResponse.json({ error: '创建分组失败' }, { status: 500 })
  }
}
