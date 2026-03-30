# 部署说明文档

## 前置要求

- Node.js 18+ 或 Bun
- MySQL 数据库

## 1. 打包项目

### 1.1 安装依赖（如果还没安装）
```bash
npm install
```

### 1.2 配置数据库
复制配置模板并修改：
```bash
cp .env.example .env
```

编辑 `.env` 文件，修改数据库连接信息：
```
DATABASE_URL="mysql://用户名:密码@主机:端口/数据库名"
```

### 1.3 生成 Prisma Client
```bash
npm run db:generate
```

### 1.4 初始化数据库表结构
```bash
npm run db:push
```

### 1.5 执行打包
```bash
npm run build
```

打包完成后，会在项目根目录生成 `.next/standalone/` 文件夹。

## 2. 部署到服务器

### 2.1 上传文件到服务器
将以下文件/文件夹上传到服务器：
- `.next/standalone/` 文件夹
- `public/` 文件夹
- `.env` 文件
- `package.json` 文件（可选）

### 2.2 在服务器上安装运行时

#### 方式一：使用 Bun（推荐）
```bash
# 安装 Bun
curl -fsSL https://bun.sh/install | bash

# 验证安装
bun --version
```

#### 方式二：使用 Node.js
```bash
# 安装 Node.js 18+
# 使用 nvm 或从官网下载安装
```

### 2.3 启动服务

#### 使用 Bun（推荐）
```bash
cd /path/to/your/project
bun .next/standalone/server.js
```

#### 使用 Node.js
```bash
cd /path/to/your/project
node .next/standalone/server.js
```

服务默认会在 `http://localhost:3000` 启动。

## 3. 使用 PM2 进程管理（生产环境推荐）

### 3.1 安装 PM2
```bash
npm install -g pm2
```

### 3.2 创建 PM2 配置文件
在项目根目录创建 `ecosystem.config.js`：

```javascript
module.exports = {
  apps: [{
    name: 'todolist',
    script: '.next/standalone/server.js',
    interpreter: 'bun',  // 如果使用 Node.js 改为 'node'
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
}
```

### 3.3 启动应用
```bash
pm2 start ecosystem.config.js
```

### 3.4 常用 PM2 命令
```bash
# 查看状态
pm2 status

# 查看日志
pm2 logs todolist

# 重启应用
pm2 restart todolist

# 停止应用
pm2 stop todolist

# 删除应用
pm2 delete todolist

# 设置开机自启
pm2 startup
pm2 save
```

## 4. 使用 Nginx 反向代理（生产环境推荐）

### 4.1 安装 Nginx
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install nginx

# CentOS/RHEL
sudo yum install nginx
```

### 4.2 配置 Nginx
创建配置文件 `/etc/nginx/sites-available/todolist`：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 4.3 启用配置
```bash
# 创建软链接
sudo ln -s /etc/nginx/sites-available/todolist /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重启 Nginx
sudo systemctl restart nginx
```

## 5. 配置 HTTPS（使用 Let's Encrypt）

### 5.1 安装 Certbot
```bash
# Ubuntu/Debian
sudo apt install certbot python3-certbot-nginx

# CentOS/RHEL
sudo yum install certbot python3-certbot-nginx
```

### 5.2 获取证书
```bash
sudo certbot --nginx -d your-domain.com
```

Certbot 会自动配置 Nginx 并启用 HTTPS。

## 6. 环境变量说明

在 `.env` 文件中配置以下变量：

```env
# 数据库连接字符串（必需）
DATABASE_URL="mysql://root:password@localhost:3306/todolist"

# 端口（可选，默认 3000）
PORT=3000

# 环境（可选）
NODE_ENV=production
```

## 7. 常见问题

### Q: 端口被占用怎么办？
A: 修改 `.env` 文件中的 `PORT` 变量，或者使用 PM2 配置文件中的端口。

### Q: 数据库连接失败？
A: 检查 `.env` 文件中的 `DATABASE_URL` 是否正确，确保数据库服务已启动。

### Q: 如何查看应用日志？
A: 使用 `pm2 logs todolist` 查看 PM2 管理的应用日志。

### Q: 如何更新应用？
A: 
1. 在本地重新打包：`npm run build`
2. 上传新的 `.next/standalone/` 文件夹到服务器
3. 重启应用：`pm2 restart todolist`

## 8. 快速部署脚本示例

创建 `deploy.sh` 脚本：

```bash
#!/bin/bash

# 1. 打包
echo "正在打包项目..."
npm run build

# 2. 上传到服务器（示例，需要修改为实际的服务器地址）
echo "正在上传文件..."
scp -r .next/standalone/ user@your-server:/path/to/project/
scp -r public/ user@your-server:/path/to/project/
scp .env user@your-server:/path/to/project/

# 3. 在服务器上重启应用
echo "正在重启应用..."
ssh user@your-server "cd /path/to/project && pm2 restart todolist"

echo "部署完成！"
```

使用方法：
```bash
chmod +x deploy.sh
./deploy.sh
```
