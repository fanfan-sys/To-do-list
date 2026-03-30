#!/bin/bash

echo "========================================"
echo "待办清单应用启动脚本"
echo "========================================"
echo ""

echo "[1/3] 检查环境变量配置..."
if [ ! -f ".env" ]; then
    echo "警告: .env 文件不存在！"
    echo "请先复制 .env.example 为 .env 并配置数据库连接"
    exit 1
fi
echo "✓ .env 文件存在"
echo ""

echo "[2/3] 检查打包文件..."
if [ ! -f ".next/standalone/server.js" ]; then
    echo "警告: 打包文件不存在！"
    echo "请先运行: npm run build"
    exit 1
fi
echo "✓ 打包文件存在"
echo ""

echo "[3/3] 启动应用..."
echo "应用将在 http://localhost:3001 启动"
echo "按 Ctrl+C 停止应用"
echo ""
echo "========================================"
echo ""

bun .next/standalone/server.js
