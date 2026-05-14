# 待办清单

一个简洁高效的待办事项管理应用，支持分组管理、周报导出和搜索功能。

## 功能特性

- ✅ 待办事项的增删改查
- 📁 分组管理（按周组织）
- 🔍 实时搜索（支持关键词高亮）
- 📊 进度统计
- 📥 周报导出（Excel格式）
- 🌓 深色模式
- 📱 响应式设计

## 技术栈

- **框架**: Next.js 16 + React 19
- **样式**: Tailwind CSS 4 + shadcn/ui
- **数据库**: MySQL + Prisma ORM
- **运行时**: Bun / Node.js

## 快速开始

### 1. 安装依赖

```bash
npm install
# 或
bun install
```

### 2. 配置数据库

复制环境变量模板：
```bash
cp .env.example .env
```

编辑 `.env` 文件，配置数据库连接：
```env
DATABASE_URL="mysql://用户名:密码@localhost:3306/todolist"
```

### 3. 初始化数据库

```bash
npm run db:generate
npm run db:push
```

### 4. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3001

## 构建部署

```bash
npm run build
npm start
```

详细部署说明请参考 [DEPLOYMENT.md](./DEPLOYMENT.md)

## 项目结构

```
├── prisma/          # 数据库模型
├── public/          # 静态资源
├── src/
│   ├── app/         # Next.js App Router
│   │   ├── api/     # API 路由
│   │   └── page.tsx # 主页面
│   ├── components/  # React 组件
│   └── lib/         # 工具函数
└── db/              # SQLite 数据库文件（开发用）
```

## 开发命令

```bash
npm run dev          # 启动开发服务器
npm run build        # 构建生产版本
npm run start        # 启动生产服务器
npm run lint         # 代码检查
npm run db:push      # 推送数据库架构
npm run db:generate  # 生成 Prisma Client
```

## License

MIT
