const http = require('http');
const fs = require('fs');
const path = require('path');

// 静态文件目录
const publicDir = path.join(__dirname);

// 创建HTTP服务器
const server = http.createServer((req, res) => {
    // 确定请求的文件路径
    let filePath = path.join(publicDir, req.url === '/' ? 'html/index.html' : req.url);
    
    // 确定文件类型
    const extname = path.extname(filePath);
    let contentType = 'text/html';
    
    switch (extname) {
        case '.js':
            contentType = 'text/javascript';
            break;
        case '.css':
            contentType = 'text/css';
            break;
        case '.json':
            contentType = 'application/json';
            break;
        case '.png':
            contentType = 'image/png';
            break;
        case '.jpg':
            contentType = 'image/jpg';
            break;
        case '.gif':
            contentType = 'image/gif';
            break;
    }
    
    // 读取文件
    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code === 'ENOENT') {
                // 文件不存在
                res.writeHead(404, { 'Content-Type': 'text/html' });
                res.end('<h1>404 - 文件未找到</h1>', 'utf-8');
            } else {
                // 服务器错误
                res.writeHead(500);
                res.end('服务器错误: ' + error.code, 'utf-8');
            }
        } else {
            // 成功响应
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

// 启动服务器
const PORT = 8081;
server.listen(PORT, () => {
    console.log(`服务器正在运行: http://localhost:${PORT}`);
    console.log('按 Ctrl+C 停止服务器');
});