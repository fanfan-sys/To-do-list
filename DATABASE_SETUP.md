# 数据库配置说明

## 快速开始

1. 复制 `.env.example` 文件并重命名为 `.env`
2. 修改 `.env` 文件中的 `DATABASE_URL` 为您的数据库连接信息

## 数据库连接字符串格式

```
mysql://用户名:密码@主机:端口/数据库名
```

## 示例

### 本地开发环境
```
DATABASE_URL="mysql://root:123456@localhost:3306/todolist"
```

### 远程数据库
```
DATABASE_URL="mysql://用户名:密码@数据库主机地址:3306/数据库名"
```

## 配置步骤

1. **创建 .env 文件**
   ```bash
   cp .env.example .env
   ```

2. **编辑 .env 文件**
   - 打开 `.env` 文件
   - 修改 `DATABASE_URL` 为您的实际数据库连接信息
   - 保存文件

3. **初始化数据库**
   ```bash
   # 生成 Prisma Client
   npm run db:generate
   
   # 推送数据库架构
   npm run db:push
   ```

## 注意事项

- `.env` 文件已添加到 `.gitignore`，不会被提交到版本控制
- `.env.example` 是配置模板，可以安全提交
- 修改数据库配置后需要重启开发服务器
