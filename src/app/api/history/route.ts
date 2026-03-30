import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

function getWeekInfo(date: Date = new Date()) {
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

function getLastWeekInfo(year: number, weekNumber: number) {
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
  const lastWeekStart = new Date(weekStart);
  lastWeekStart.setDate(weekStart.getDate() - 7);
  
  return getWeekInfo(lastWeekStart);
}

function getWeekDateRangeForQuery(year: number, weekNumber: number) {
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
  weekEnd.setDate(weekStart.getDate() + 7);
  
  return { weekStart, weekEnd };
}

async function carryOverUncompletedTodos(targetYear: number, targetWeek: number) {
  const lastWeek = getLastWeekInfo(targetYear, targetWeek);
  const { weekStart: lastWeekStart, weekEnd: lastWeekEnd } = getWeekDateRangeForQuery(lastWeek.year, lastWeek.weekNumber);
  
  const lastWeekGroups = await db.group.findMany({
    where: {
      year: lastWeek.year,
      weekNumber: lastWeek.weekNumber,
      deletedAt: null
    },
    include: {
      todos: {
        where: {
          completed: false,
          deletedAt: null
        }
      }
    }
  });
  
  const lastWeekUngroupedTodos = await db.todo.findMany({
    where: {
      groupId: null,
      completed: false,
      deletedAt: null,
      createdAt: {
        gte: lastWeekStart,
        lt: lastWeekEnd
      }
    }
  });
  
  if (lastWeekGroups.length === 0 && lastWeekUngroupedTodos.length === 0) {
    return;
  }
  
  for (const lastWeekGroup of lastWeekGroups) {
    let targetGroup = await db.group.findFirst({
      where: {
        name: lastWeekGroup.name,
        year: targetYear,
        weekNumber: targetWeek,
        deletedAt: null
      }
    });
    
    if (!targetGroup) {
      targetGroup = await db.group.create({
        data: {
          name: lastWeekGroup.name,
          color: lastWeekGroup.color,
          year: targetYear,
          weekNumber: targetWeek
        }
      });
    }
    
    for (const uncompletedTodo of lastWeekGroup.todos) {
      const existingTodo = await db.todo.findFirst({
        where: {
          title: uncompletedTodo.title,
          groupId: targetGroup.id,
          deletedAt: null
        }
      });
      
      if (!existingTodo) {
        await db.todo.create({
          data: {
            title: uncompletedTodo.title,
            groupId: targetGroup.id,
            completed: false
          }
        });
      }
    }
  }
  
  for (const uncompletedTodo of lastWeekUngroupedTodos) {
    const existingTodo = await db.todo.findFirst({
      where: {
        title: uncompletedTodo.title,
        groupId: null,
        deletedAt: null
      }
    });
    
    if (!existingTodo) {
      await db.todo.create({
        data: {
          title: uncompletedTodo.title,
          groupId: null,
          completed: false
        }
      });
    }
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const yearParam = searchParams.get('year');
    const weekParam = searchParams.get('week');
    
    let targetYear: number;
    let targetWeek: number;
    const currentWeekInfo = getWeekInfo();
    
    if (yearParam && weekParam) {
      targetYear = parseInt(yearParam);
      targetWeek = parseInt(weekParam);
    } else {
      targetYear = currentWeekInfo.year;
      targetWeek = currentWeekInfo.weekNumber;
    }
    
    const isCurrentWeek = targetYear === currentWeekInfo.year && targetWeek === currentWeekInfo.weekNumber;
    if (isCurrentWeek) {
      await carryOverUncompletedTodos(targetYear, targetWeek);
    }
    
    const groups = await db.group.findMany({
      where: {
        year: targetYear,
        weekNumber: targetWeek,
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
    });
    
    const allGroups = await db.group.findMany({
      where: {
        deletedAt: null
      },
      select: {
        year: true,
        weekNumber: true
      },
      distinct: ['year', 'weekNumber'],
      orderBy: [
        { year: 'desc' },
        { weekNumber: 'desc' }
      ]
    });
    
    return NextResponse.json({
      groups,
      weekInfo: { year: targetYear, weekNumber: targetWeek },
      allWeeks: allGroups
    });
  } catch (error) {
    console.error('获取历史周数据失败:', error);
    return NextResponse.json({ error: '获取历史周数据失败' }, { status: 500 });
  }
}
