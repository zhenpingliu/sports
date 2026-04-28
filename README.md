# SportPal - 运动伙伴

一款帮助运动爱好者找到志同道合伙伴的微信小程序应用。

## 功能特点

- 🏀 **运动匹配** - 根据运动类型找到附近志同道合的运动伙伴
- 📅 **活动预约** - 发布和参与各类运动活动
- 💬 **即时通讯** - 活动群聊和私聊功能
- 📍 **位置服务** - 查看附近活动和场地
- 📊 **运动记录** - 记录运动历史和统计数据

## 技术栈

### 前端
- 微信小程序原生开发
- TDesign 组件库

### 后端
- Node.js + Express
- MySQL 数据库
- JWT 认证

## 项目结构

```
├── miniprogram/          # 微信小程序前端
│   ├── pages/           # 页面目录
│   ├── components/      # 组件目录
│   └── assets/          # 静态资源
│
├── backend/             # 后端服务
│   ├── src/             # 源代码
│   └── database/        # 数据库脚本
│
└── SPEC.md              # 产品规范文档
```

## 快速开始

### 1. 初始化数据库

```bash
cd backend/database
mysql -u root -p < init.sql
```

### 2. 配置后端

```bash
cd backend
cp .env.example .env
# 编辑 .env 配置数据库连接
```

### 3. 安装依赖并启动后端

```bash
cd backend
npm install
npm start
```

### 4. 打开微信开发者工具

1. 下载并安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 创建新项目，选择 `miniprogram` 目录
3. 在 `project.config.json` 中配置你的 AppID
4. 编译运行

## 界面预览

应用采用活力橙色为主色调，配合现代简约的设计风格，界面友好美观。

## API 接口

详细接口文档请查看 [SPEC.md](./SPEC.md)

## License

MIT
