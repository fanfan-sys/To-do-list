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
  // 先检查目标周是否已经有数据了，如果有就不再顺延
  const existingTargetGroups = await db.group.findMany({
    where: {
      year: targetYear,
      weekNumber: targetWeek,
      deletedAt: null
    }
  });

  // 如果目标周已经有分组，说明用户已经在这个周创建/修改过数据，不再自动顺延
  if (existingTargetGroups.length > 0) {
    return;
  }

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

  // 批量创建所有目标分组（先收集需要创建的）
  const groupsToCreate = lastWeekGroups.map(g => ({
    name: g.name,
    color: g.color,
    hidden: g.hidden,
    year: targetYear,
    weekNumber: targetWeek
  }));

  if (groupsToCreate.length > 0) {
    await db.group.createMany({ data: groupsToCreate });
  }

  // 一次性查询所有刚创建的目标分组
  const targetGroupNames = lastWeekGroups.map(g => g.name);
  const allTargetGroups = await db.group.findMany({
    where: {
      name: { in: targetGroupNames },
      year: targetYear,
      weekNumber: targetWeek,
      deletedAt: null
    }
  });
  const targetGroupMap = new Map(allTargetGroups.map(g => [g.name, g]));

  // 收集所有需要创建的待办
  const todosToCreate: { title: string; groupId: string }[] = [];

  for (const lastWeekGroup of lastWeekGroups) {
    const targetGroup = targetGroupMap.get(lastWeekGroup.name);
    if (!targetGroup) continue;

    for (const uncompletedTodo of lastWeekGroup.todos) {
      todosToCreate.push({
        title: uncompletedTodo.title,
        groupId: targetGroup.id
      });
    }
  }

  // 批量查询已存在的待办（避免重复创建）
  if (todosToCreate.length > 0) {
    const allGroupIds = [...new Set(todosToCreate.map(t => t.groupId))];
    const allTitles = [...new Set(todosToCreate.map(t => t.title))];

    const existingTodos = await db.todo.findMany({
      where: {
        title: { in: allTitles },
        groupId: { in: allGroupIds },
        deletedAt: null
      },
      select: { title: true, groupId: true }
    });
    const existingSet = new Set(existingTodos.map(t => `${t.title}::${t.groupId}`));

    const newTodos = todosToCreate.filter(t => !existingSet.has(`${t.title}::${t.groupId}`));
    if (newTodos.length > 0) {
      await db.todo.createMany({ data: newTodos });
    }
  }

  // 处理未分组待办
  if (lastWeekUngroupedTodos.length > 0) {
    const ungroupedTitles = lastWeekUngroupedTodos.map(t => t.title);
    const existingUngrouped = await db.todo.findMany({
      where: {
        title: { in: ungroupedTitles },
        groupId: null,
        deletedAt: null
      },
      select: { title: true }
    });
    const existingUngroupedSet = new Set(existingUngrouped.map(t => t.title));

    const newUngroupedTodos = lastWeekUngroupedTodos
      .filter(t => !existingUngroupedSet.has(t.title))
      .map(t => ({ title: t.title, groupId: null! }));

    // createMany doesn't support null groupId well, do individual creates but in parallel
    if (newUngroupedTodos.length > 0) {
      await Promise.all(
        newUngroupedTodos.map(t =>
          db.todo.create({
            data: { title: t.title, groupId: null, completed: false }
          })
        )
      );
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
    }, {
      headers: { 'Cache-Control': 'private, max-age=30, stale-while-revalidate=60' }
    });
  } catch (error) {
    console.error('获取历史周数据失败:', error);
    return NextResponse.json({ error: '获取历史周数据失败' }, { status: 500 });
  }
}
