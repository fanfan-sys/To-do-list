import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ExcelJS from 'exceljs'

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

function getWeekDateRange(year: number, weekNumber: number) {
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
  weekEnd.setDate(weekStart.getDate() + 6);
  
  return { weekStart, weekEnd };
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
    
    const { weekStart, weekEnd } = getWeekDateRange(targetYear, targetWeek);
    
    const groups = await db.group.findMany({
      where: {
        year: targetYear,
        weekNumber: targetWeek,
        deletedAt: null
      },
      include: {
        todos: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          select: { title: true, completed: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sheet1');
    
    // 样式定义
    const headerBlue = {
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1F4E79' }
      },
      font: {
        color: { argb: 'FFFFFFFF' },
        bold: true
      },
      border: {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      }
    };
    
    const headerLightBlue = {
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFAED5F1' }
      },
      font: {
        bold: true
      },
      border: {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      }
    };
    
    const headerYellow = {
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFFE699' }
      },
      font: {
        bold: true
      },
      border: {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      }
    };
    
    const normalCell = {
      border: {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      },
      alignment: {
        vertical: 'middle',
        wrapText: true
      }
    };
    
    // 第一行：标题
    worksheet.mergeCells('A1:J1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = `周报（${weekStart.getFullYear()}.${weekStart.getMonth() + 1}.${weekStart.getDate()} - ${weekEnd.getFullYear()}.${weekEnd.getMonth() + 1}.${weekEnd.getDate()}）`;
    titleCell.style = {
      ...headerBlue,
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    
    // 第二行：小标题
    worksheet.mergeCells('A2:J2');
    const subTitleCell = worksheet.getCell('A2');
    subTitleCell.value = '月度重点任务达成进展';
    subTitleCell.style = {
      ...headerLightBlue,
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    
    // 第三行：表头
    const headers1 = ['重点工作项*', '重点工作目标（SMART）*', null, null, null, '进度*', null, '偏差情况*'];
    const row3 = worksheet.addRow(headers1);
    row3.eachCell((cell, colNumber) => {
      if (colNumber === 1 || colNumber === 2 || colNumber === 6 || colNumber === 8) {
        cell.style = { ...headerLightBlue, alignment: { horizontal: 'center', vertical: 'middle' } };
      } else {
        cell.style = headerLightBlue;
      }
    });
    
    // 合并表头单元格
    worksheet.mergeCells('B3:E3');
    worksheet.mergeCells('F3:G3');
    worksheet.mergeCells('H3:J3');
    
    let currentRow = 4;
    
    // 添加本周数据（按项目合并显示）
    for (const group of groups) {
      if (group.todos.length > 0) {
        const completedCount = group.todos.filter(todo => todo.completed).length;
        const totalCount = group.todos.length;
        const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
        const progressText = `${progressPercent}%`;
        const deviationText = completedCount === totalCount ? '' : '进行中';
        
        // 将所有待办标题合并为一个字符串
        const allTodoTitles = group.todos.map(todo => todo.title).join('；');
        
        const row = worksheet.addRow([
          group.name,
          allTodoTitles,
          null,
          null,
          null,
          progressText,
          null,
          deviationText
        ]);
        
        row.eachCell((cell) => {
          cell.style = normalCell;
        });
        
        // 合并单元格
        worksheet.mergeCells(`B${currentRow}:E${currentRow}`);
        worksheet.mergeCells(`F${currentRow}:G${currentRow}`);
        worksheet.mergeCells(`H${currentRow}:J${currentRow}`);
        
        currentRow++;
      }
    }
    
    // 本周工作标题
    worksheet.mergeCells(`A${currentRow}:J${currentRow}`);
    const thisWeekTitleCell = worksheet.getCell(`A${currentRow}`);
    thisWeekTitleCell.value = '本周工作';
    thisWeekTitleCell.style = {
      ...headerBlue,
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    currentRow++;
    
    // 本周工作表头
    const headers2 = ['项目', '工作内容', '周一', '周二', '周三', '周四', '周五', '周六', '周日', '合计（单位：h）'];
    const thisWeekHeaderRow = worksheet.addRow(headers2);
    thisWeekHeaderRow.eachCell((cell) => {
      cell.style = { ...headerLightBlue, alignment: { horizontal: 'center', vertical: 'middle' } };
    });
    currentRow++;
    
    // 添加本周数据（只包含已完成的待办）
    for (const group of groups) {
      const completedTodos = group.todos.filter(todo => todo.completed);
      if (completedTodos.length > 0) {
        const groupStartRow = currentRow;
        
        for (let i = 0; i < completedTodos.length; i++) {
          const todo = completedTodos[i];
          const row = worksheet.addRow([
            i === 0 ? group.name : null,
            todo.title,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null
          ]);
          
          row.eachCell((cell) => {
            cell.style = normalCell;
          });
          
          currentRow++;
        }
        
        // 合并同一项目的单元格
        if (completedTodos.length > 1) {
          worksheet.mergeCells(`A${groupStartRow}:A${currentRow - 1}`);
        }
      }
    }
    
    // 工时合计行
    const totalHoursRow = worksheet.addRow([
      '工时合计（单位：h）',
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null
    ]);
    totalHoursRow.eachCell((cell, colNumber) => {
      if (colNumber === 1) {
        cell.style = { ...headerLightBlue, alignment: { horizontal: 'center', vertical: 'middle' } };
      } else if (colNumber === 2) {
        cell.style = { ...headerYellow, alignment: { horizontal: 'center', vertical: 'middle' } };
      } else {
        cell.style = { ...headerYellow, alignment: { horizontal: 'center', vertical: 'middle' } };
      }
    });
    
    // 合并工时合计单元格
    worksheet.mergeCells(`A${currentRow}:B${currentRow}`);
    currentRow++;
    
    // 下周工作计划标题
    worksheet.mergeCells(`A${currentRow}:J${currentRow}`);
    const nextWeekTitleCell = worksheet.getCell(`A${currentRow}`);
    nextWeekTitleCell.value = '下周工作计划';
    nextWeekTitleCell.style = {
      ...headerBlue,
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    currentRow++;
    
    // 添加下周工作计划（只添加未完成的待办）
    let todoIndex = 1;
    for (const group of groups) {
      const uncompletedTodos = group.todos.filter(todo => !todo.completed);
      
      for (const todo of uncompletedTodos) {
        const row = worksheet.addRow([
          `${todoIndex}、完成${group.name}${todo.title}。`,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null
        ]);
        
        row.eachCell((cell, colNumber) => {
          if (colNumber === 1) {
            cell.style = {
              ...normalCell,
              alignment: { vertical: 'middle', horizontal: 'left', wrapText: true }
            };
          } else {
            cell.style = normalCell;
          }
        });
        
        // 合并下周工作计划单元格
        worksheet.mergeCells(`A${currentRow}:J${currentRow}`);
        
        todoIndex++;
        currentRow++;
      }
    }
    
    // 设置列宽
    worksheet.columns = [
      { width: 25 },
      { width: 50 },
      { width: 10 },
      { width: 10 },
      { width: 10 },
      { width: 10 },
      { width: 10 },
      { width: 10 },
      { width: 10 },
      { width: 15 }
    ];
    
    const buffer = await workbook.xlsx.writeBuffer();
    
    const fileName = `李志浩周报（${weekStart.getFullYear()}.${weekStart.getMonth() + 1}.${weekStart.getDate()} - ${weekEnd.getFullYear()}.${weekEnd.getMonth() + 1}.${weekEnd.getDate()}）.xlsx`;
    
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Disposition': `attachment; filename="${encodeURIComponent(fileName)}"`,
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }
    });
    
  } catch (error) {
    console.error('导出周报失败:', error);
    return NextResponse.json({ error: '导出周报失败', details: String(error) }, { status: 500 });
  }
}
