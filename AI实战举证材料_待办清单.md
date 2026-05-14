# AI实战举证材料

## 项目名称：智能待办事项管理系统（TodoList）

---

## 一、项目概述

### 1.1 项目简介
本项目是一个基于 **Next.js 16 + TypeScript** 开发的全栈待办事项管理系统，采用 **周视图** 管理模式，支持分组管理、任务追踪、进度统计和周报导出等核心功能。系统采用现代化的前端技术栈和 MySQL 数据库，实现了完整的数据持久化和业务逻辑。

### 1.2 核心价值
- **周维度管理**：以周为单位组织待办事项，便于周期性工作规划
- **可视化进度**：实时展示任务完成进度，提升工作效率
- **数据导出**：支持一键导出 Excel 周报，满足汇报需求
- **响应式设计**：适配桌面端和移动端，随时随地管理任务

---

## 二、技术架构

### 2.1 技术栈

| 类别 | 技术 | 版本 | 用途 |
|------|------|------|------|
| **前端框架** | Next.js | ^16.1.1 | React 全栈框架，支持 SSR/SSG |
| **开发语言** | TypeScript | ^5.x | 类型安全的 JavaScript 超集 |
| **UI 组件库** | shadcn/ui (Radix UI) | 最新版 | 高质量无障碍组件库 |
| **样式方案** | Tailwind CSS | ^4.x | 原子化 CSS 框架 |
| **ORM 框架** | Prisma | ^6.11.1 | 类型安全的数据库操作 |
| **数据库** | MySQL | 8.x | 关系型数据库 |
| **Excel 处理** | ExcelJS | ^4.4.0 | 服务端生成 Excel 文件 |
| **状态管理** | React Hooks | 内置 | useState、useEffect、useCallback |
| **图标库** | Lucide React | ^0.525x | 现代化 SVG 图标 |
| **通知组件** | Sonner | ^2.0.6 | 优雅的 Toast 提示 |
| **日期处理** | date-fns | ^4.1.0 | 轻量级日期工具库 |

### 2.2 项目结构

```
todolist/
├── prisma/
│   └── schema.prisma          # 数据库模型定义
├── src/
│   ├── app/
│   │   ├── api/               # API 路由
│   │   │   ├── todos/         # 待办 CRUD 接口
│   │   │   ├── groups/        # 分组管理接口
│   │   │   ├── history/       # 历史周数据接口
│   │   │   └── export-weekly-report/  # 周报导出
│   │   ├── page.tsx           # 主页面组件
│   │   ├── layout.tsx         # 应用布局
│   │   └── globals.css        # 全局样式
│   ├── components/
│   │   └── ui/                # shadcn/ui 组件（50+）
│   ├── hooks/                 # 自定义 Hooks
│   └── lib/
│       ├── db.ts              # Prisma 客户端实例
│       └── utils.ts           # 工具函数
├── package.json               # 依赖配置
└── next.config.ts             # Next.js 配置
```

### 2.3 数据库设计

**Group 分组表**
```sql
- id: String (主键, CUID)
- name: String (分组名称)
- color: String (颜色标识)
- year: Int (年份)
- weekNumber: Int (周数)
- createdAt/updatedAt: DateTime
- deletedAt: DateTime? (软删除)
- 唯一约束: [year, weekNumber, name]
```

**Todo 待办表**
```sql
- id: String (主键, CUID)
- title: String (待办内容)
- completed: Boolean (完成状态)
- groupId: String? (外键关联 Group)
- completedAt: DateTime? (完成时间)
- createdAt/updatedAt: DateTime
- deletedAt: DateTime? (软删除)
```

**关系设计**：
- 一个分组可包含多个待办（一对多）
- 待办支持未分组状态（groupId 可为空）
- 支持软删除机制（deletedAt 字段）

---

## 三、核心功能实现

### 3.1 分组管理功能

#### 功能描述
支持按周创建、编辑、删除分组，每个分组用不同颜色标识，便于视觉区分。

#### 实现亮点
- **自动继承上周分组**：新的一周开始时，系统自动将上周的分组复制到当前周（`copyLastWeekGroupsToCurrentWeek` 函数）
- **唯一性约束**：同一周内不允许重名分组（数据库层约束）
- **9种预设颜色**：提供红、橙、黄、绿、青、蓝、紫、粉、灰 9 种颜色选择

#### API 接口
```typescript
// 创建分组
POST /api/groups
Body: { name: string, color?: string, year?: number, weekNumber?: number }

// 获取当前周分组（含自动复制逻辑）
GET /api/groups

// 更新分组
PUT /api/groups/[id]
Body: { name: string, color: string }

// 删除分组（级联删除待办）
DELETE /api/groups/[id]
```

#### 代码示例
```typescript
// 自动复制上周分组到当前周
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
  
  for (const group of lastWeekGroups) {
    const existingGroup = await db.group.findFirst({
      where: {
        name: group.name,
        year: currentWeek.year,
        weekNumber: currentWeek.weekNumber,
        deletedAt: null
      }
    })
    
    if (!existingGroup) {
      await db.group.create({
        data: {
          name: group.name,
          color: group.color,
          year: currentWeek.year,
          weekNumber: currentWeek.weekNumber
        }
      })
    }
  }
}
```

---

### 3.2 待办事项 CRUD

#### 功能描述
完整的待办生命周期管理：创建、查看、编辑、删除、状态切换。

#### 实现亮点
- **点击即编辑**：优化用户体验，点击待办项直接打开编辑对话框
- **事件隔离**：通过 `e.stopPropagation()` 和元素判断避免误触发
- **多位置同步更新**：卡片内、展开对话框内的待办状态实时同步

#### API 接口
```typescript
// 创建待办
POST /api/todos
Body: { title: string, groupId?: string }

// 更新待办（状态或内容）
PUT /api/todos/[id]
Body: { completed?: boolean, title?: string }

// 删除待办
DELETE /api/todos/[id]

// 获取未分组待办
GET /api/todos/ungrouped
```

#### 交互优化代码
```typescript
const renderTodoItem = (todo: Todo, groupId: string | null) => (
  <div
    className="group flex items-start gap-3 p-4 rounded-xl cursor-pointer"
    onClick={(e) => {
      // 避免点击按钮或复选框时触发编辑
      if ((e.target as HTMLElement).closest('button') || 
          (e.target as HTMLElement).closest('[role="checkbox"]')) return
      
      // 打开编辑对话框
      setEditingTodo(todo)
      setEditTodoTitle(todo.title)
      setEditTodoOpen(true)
    }}
  >
    <Checkbox onCheckedChange={() => handleToggleTodo(todo, groupId)} />
    {/* ... */}
  </div>
)
```

---

### 3.3 周视图导航

#### 功能描述
支持按周切换查看历史数据和未来计划，包含本周标识和历史周选择器。

#### 实现亮点
- **ISO 周计算算法**：准确计算每周的起止日期（周一至周日）
- **快速导航**：上一周/下一周/本周快捷按钮
- **历史下拉选择**：展示所有有数据的周供快速跳转
- **当前周高亮**：非当前周显示"历史"标签

#### 核心算法
```typescript
function getWeekStartAndEnd(year: number, weekNumber: number) {
  const jan1 = new Date(year, 0, 1);
  const day = jan1.getDay();
  
  // 计算第一个周一
  const firstMonday = new Date(jan1);
  if (day > 1) {
    firstMonday.setDate(jan1.getDate() + (8 - day));
  } else if (day === 0) {
    firstMonday.setDate(jan1.getDate() + 1);
  }
  
  // 计算目标周的起止日
  const weekStart = new Date(firstMonday);
  weekStart.setDate(firstMonday.getDate() + (weekNumber - 1) * 7);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  
  return { weekStart, weekEnd };
}
```

---

### 3.4 进度统计与可视化

#### 功能描述
实时计算并展示任务完成进度，包括全局进度条和各分组的独立进度。

#### 数据指标
- **总任务数**：所有分组 + 未分组的待办总数
- **已完成数**：completed=true 的待办数量
- **完成率**：Math.round((completed / total) * 100)
- **分组进度**：每个分组独立的完成百分比

#### 视觉呈现
```tsx
{/* 全局进度条 */}
<div className="h-2 bg-muted rounded-full overflow-hidden">
  <div 
    className="h-full bg-gradient-to-r from-primary to-primary/80 rounded-full transition-all duration-500"
    style={{ width: `${progress}%` }}
  />
</div>

{/* 分组进度 */}
<div className="h-1.5 bg-muted rounded-full overflow-hidden">
  <div 
    className="h-full rounded-full transition-all duration-500"
    style={{ width: `${cardProgress}%`, backgroundColor: group.color }}
  />
</div>
```

---

### 3.5 周报导出功能

#### 功能描述
一键导出符合企业规范的 Excel 周报，包含重点工作进展、本周工作明细、下周工作计划。

#### 导出内容结构
1. **月度重点任务达成进展**
   - 重点工作项（分组名称）
   - 工作目标（该分组下所有待办）
   - 完成进度（百分比）
   - 偏差情况

2. **本周工作**
   - 按项目分类的工作内容表格
   - 包含周一至周日工时列
   - 仅展示已完成的待办

3. **下周工作计划**
   - 未完成任务列表
   - 自动编号格式化输出

#### 技术实现
```typescript
import ExcelJS from 'exceljs'

// 定义专业样式
const headerBlue = {
  fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E79' } },
  font: { color: { argb: 'FFFFFFFF' }, bold: true },
  border: { /* 边框样式 */ }
}

// 单元格合并与格式化
worksheet.mergeCells('A1:J1')  // 标题行合并
worksheet.mergeCells(`B${row}:E${row}`)  // 内容区域合并

// 动态文件名
const fileName = `周报（${startDate} - ${endDate}）.xlsx`
```

---

### 3.6 主题切换功能

#### 功能描述
支持明暗主题切换，遵循用户系统偏好，本地存储用户选择。

#### 实现逻辑
```typescript
const [theme, setTheme] = useState<'light' | 'dark'>('light')

// 初始化：读取 localStorage 或系统偏好
useEffect(() => {
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme) {
    setTheme(savedTheme)
  } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    setTheme('dark')
  }
}, [])

// 应用主题
useEffect(() => {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  localStorage.setItem('theme', theme)
}, [theme])
```

---

### 3.7 展开详情对话框

#### 功能描述
点击分组标题可展开查看该分组的完整待办列表，支持大屏展示和直接操作。

#### 特色功能
- **动态尺寸**：最大宽度 1152px，高度自适应（90vh）
- **内联编辑**：可直接在对话框中修改分组名称（失焦保存）
- **快速添加**：对话框内提供添加待办入口
- **实时同步**：对话框内外数据双向同步

---

### 3.8 输入框自动换行

#### 功能描述
新增/编辑待办的文本输入框支持长文本自动换行，提升输入体验。

#### 技术方案
```tsx
<Textarea
  className="min-h-[120px] text-base resize-y"
  style={{
    wordBreak: 'break-all',      // 强制断行（处理连续字符）
    whiteSpace: 'pre-wrap',      // 保留空白符并允许换行
    overflowWrap: 'break-word'   // 长单词断行
  }}
/>
```

---

## 四、用户体验优化

### 4.1 交互动效
- **平滑过渡**：所有状态变化使用 `transition-all duration-200/300`
- **悬停反馈**：卡片悬停阴影加深（`hover:shadow-md` → `hover:shadow-xl`）
- **渐变背景**：页面使用 `bg-gradient-to-br` 渐变背景
- **毛玻璃效果**：头部导航栏使用 `backdrop-blur-xl` 效果

### 4.2 响应式布局
```tsx
<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
  {/* 卡片网格：移动端单列 → 平板双列 → 桌面三列 */}
</div>
```

### 4.3 无障碍访问
- 使用 Radix UI 组件确保键盘导航支持
- 语义化 HTML 结构（Dialog、Button、Checkbox 等）
- ARIA 属性支持屏幕阅读器

### 4.4 错误处理
- **Toast 提示**：所有操作成功/失败都有即时反馈
- **确认对话框**：删除操作需二次确认
- **输入校验**：必填项验证、空值拦截
- **异常捕获**：API 调用统一 try-catch 处理

---

## 五、API 接口总览

| 方法 | 路径 | 功能 | 参数 |
|------|------|------|------|
| POST | `/api/todos` | 创建待办 | title, groupId? |
| PUT | `/api/todos/[id]` | 更新待办 | completed?, title? |
| DELETE | `/api/todos/[id]` | 删除待办 | - |
| GET | `/api/todos/ungrouped` | 获取未分组待办 | - |
| GET | `/api/groups` | 获取当前周分组 | - |
| POST | `/api/groups` | 创建分组 | name, color?, year?, weekNumber? |
| PUT | `/api/groups/[id]` | 更新分组 | name, color |
| DELETE | `/api/groups/[id]` | 删除分组 | - |
| GET | `/api/history` | 获取历史周数据 | year, week |
| GET | `/api/export-weekly-report` | 导出周报 Excel | year?, week? |

---

## 六、项目特色与创新点

### 6.1 周维度时间管理
区别于传统待办应用的天/月视图，本系统采用**周维度**管理，更贴合实际工作节奏（如周会、周报场景）。

### 6.2 智能数据迁移
新一周启动时自动继承上周分组结构，减少重复配置工作量，体现"自动化"思维。

### 6.3 企业级报表导出
内置符合国内企业规范的周报模板，支持一键导出，打通"执行→记录→汇报"闭环。

### 6.4 渐进式交互设计
- **L0 基础操作**：复选框切换完成状态
- **L1 快捷操作**：点击打开编辑
- **L2 高级操作**：右键菜单（编辑/删除）

### 6.5 视觉层次分明
- 分组顶部彩色条带（1px 高度渐变）
- 进度条色彩与分组色联动
- 完成态文字删除线 + 灰色淡化

---

## 七、性能优化措施

### 7.1 前端优化
- **React.memo**：组件级别避免不必要的重渲染
- **useCallback**：稳定的事件处理函数引用
- **懒加载**：对话框组件按需渲染
- **CSS 过渡硬件加速**：transform 和 opacity 动画

### 7.2 后端优化
- **Prisma 查询优化**：只查询必要字段（select/include）
- **批量操作**：周报导出一次性获取全量数据
- **索引利用**：数据库唯一约束自带索引

### 7.3 用户体验优化
- **加载状态**：数据请求期间显示 spinner
- **乐观更新**：前端先更新 UI，后端异步确认
- **防抖节流**：输入框失焦才提交（如分组名称编辑）

---

## 八、部署与运行

### 8.1 本地开发
```bash
# 安装依赖
npm install

# 配置数据库
cp .env.example .env
# 编辑 DATABASE_URL=mysql://user:password@localhost:3306/todolist

# 同步数据库
npx prisma db push

# 启动开发服务器
npm run dev
# 访问 http://localhost:3001
```

### 8.2 生产部署
```bash
# 构建
npm run build

# 启动生产服务
npm start
```

### 8.3 环境要求
- Node.js >= 18
- MySQL >= 8.0
- npm 或 bun 包管理器

---

## 九、总结与反思

### 9.1 技术收获
1. **全栈开发能力**：掌握 Next.js API Routes 实现前后端一体化
2. **ORM 实战经验**：深入理解 Prisma 的类型安全查询和迁移机制
3. **组件化思维**：基于 shadcn/ui 构建可复用的 UI 组件体系
4. **工程化实践**：TypeScript 严格模式、ESLint 代码规范

### 9.2 业务理解
1. **用户场景洞察**：从"写待办"到"导出周报"的完整工作流
2. **数据建模能力**：周维度 + 分组的层级关系设计
3. **产品思维培养**：从功能实现到体验优化的迭代过程

### 9.3 可改进方向
- [ ] 引入拖拽排序（@dnd-kit 已集成但未使用）
- [ ] 添加用户认证系统（next-auth 已引入）
- [ ] 支持待办优先级、截止日期等扩展字段
- [ ] 实现数据可视化图表（recharts 已引入）
- [ ] 添加 PWA 支持，实现离线访问
- [ ] 引入 WebSocket 实现多端实时同步

---

## 十、附录

### 10.1 关键依赖版本
```json
{
  "next": "^16.1.1",
  "react": "^19.0.0",
  "prisma": "^6.11.1",
  "tailwindcss": "^4",
  "exceljs": "^4.4.0",
  "sonner": "^2.0.6"
}
```

### 10.2 代码统计
- **总代码量**：约 2000+ 行（含注释和空行）
- **组件数量**：主组件 1 个 + UI 组件 50+ 个
- **API 接口**：10 个 RESTful 接口
- **数据库表**：2 张（Group、Todo）

### 10.3 截图说明
> （此处应附上项目运行截图，包括主页、添加对话框、编辑对话框、周报导出效果等）

---

**文档编写日期**：2026年4月9日  
**项目作者**：李志浩  
**技术支持**：Next.js + TypeScript + Prisma + MySQL