# 匿名聊天室

基于 Node.js + React 的端到端加密匿名聊天室。

![演示](docs/demo.gif)

## 特性

- **端到端加密**: 使用 ECDH + AES-GCM，服务端无法解密内容
- **房间制**: 创建/加入房间，支持多人聊天
- **随机匿名昵称**: 自动分配如"隐匿的熊猫"等匿名身份
- **消息类型**: 文字、图片、文件支持
- **零日志**: 服务端不存储任何消息，刷新即消失
- **响应式UI**: 暗色主题，支持移动端

## 快速开始

```bash
# 启动服务端
cd server
npm install
npm run dev

# 启动客户端（新开终端）
cd client
npm install
npm run dev
```

- 客户端: <http://localhost:5173>
- 服务端: <http://localhost:3001>

## 技术架构

| 层级 | 技术                                      |
| ---- | ----------------------------------------- |
| 前端 | React 18 + Vite + TailwindCSS + Lucide    |
| 后端 | Express + Socket.IO                       |
| 加密 | Web Crypto API (ECDH P-256 + AES-256-GCM) |

## 加密流程

1. 客户端进入房间时生成 ECDH 密钥对
2. 公钥广播给房间内其他成员
3. 使用 ECDH 协商对称密钥
4. 消息用 AES-256-GCM 加密后通过 Socket.IO 转发
5. 文件/图片同样加密后传输

## 安全要点

- 服务端仅中继加密后的密文
- 所有消息仅存于客户端内存
- 不记录 IP、不使用 cookie 追踪
- 房间最后一人离开后自动销毁
- 速率限制防止滥用

## Docker 部署

### 方式一：单容器部署（推荐测试用）

```bash
docker-compose up -d
```

访问 <http://localhost:3001>

### 方式二：分离部署（前后端独立）

```bash
docker-compose -f docker-compose.full.yml up -d
```

- 前端: <http://localhost:8080>
- 后端 API: <http://localhost:3001>

### 方式三：生产环境构建

```bash
# 构建镜像
docker build -t anonymous-chatroom .

# 运行
docker run -d -p 3001:3001 --name chatroom anonymous-chatroom
```

### 环境变量

| 变量         | 说明              | 默认值                  |
| ------------ | ----------------- | ----------------------- |
| `PORT`       | 服务端端口        | 3001                    |
| `CLIENT_URL` | 前端URL（CORS用） | <http://localhost:5173> |
| `NODE_ENV`   | 运行环境          | production              |
