# 运动伙伴 (SportPal) - 产品规范

## 1. Concept & Vision

一款帮助运动爱好者找到志同道合伙伴的微信小程序。用户可以发起运动活动、预约参与、实时聊天，记录运动轨迹，让运动不再孤单。整体风格活力十足、友好温暖，传递"一起运动更快乐"的理念。

## 2. Design Language

### 美学方向
- 运动风格 + 活力现代感
- 圆润的卡片设计，动感弧线
- 充满能量的渐变色点缀

### 色彩系统
```
主色（活力橙）: #FF6B35
辅助色（活力蓝）: #4ECDC4
强调色（阳光黄）: #FFE66D
背景色: #F7F9FC
深色文字: #2D3436
浅色文字: #636E72
成功色: #00B894
错误色: #E74C3C
```

### 字体
- 主字体：系统默认字体
- 标题：16-20px，加粗
- 正文：14px，常规
- 辅助：12px，浅色

### 组件规范
- 卡片圆角：16rpx
- 按钮圆角：24rpx
- 间距基准：16rpx
- 阴影：0 4rpx 16rpx rgba(0,0,0,0.08)

## 3. Layout & Structure

### 页面结构
1. **首页** - 运动匹配 + 附近活动
2. **发现** - 浏览和搜索活动
3. **发布** - 创建运动活动
4. **消息** - 即时通讯列表
5. **我的** - 用户资料和运动记录

### 导航
- 底部 TabBar：首页、发现、发布(中心突出)、消息、我的
- 发布按钮使用圆形渐变背景突出显示

## 4. Features & Interactions

### 4.1 用户资料
- 微信一键登录
- 完善个人资料：昵称、头像、运动偏好（多选）、技能水平、技能水平
- 位置授权，获取当前位置

### 4.2 运动匹配
- 根据运动类型筛选附近用户
- 卡片式展示匹配用户
- 点击可查看详情并发起约运动

### 4.3 活动预约
- 创建活动：运动类型、时间、地点、人数限制、难度、备注
- 活动列表：按距离/时间/类型筛选
- 报名参与：人满则不可加入
- 活动详情：参与人员、地图位置、发起人信息

### 4.4 即时通讯
- 活动群聊：每个活动自动创建群聊
- 私聊：与单个用户聊天
- 消息列表：展示最新消息和未读数

### 4.5 位置服务
- 地图选点：发布活动时选择地点
- 附近活动：显示距离和位置
- 导航跳转：打开腾讯/高德地图导航

### 4.6 运动记录
- 参与的活动历史
- 累计运动次数、时长
- 个人运动成就

## 5. Component Inventory

### 底部导航栏
- 5个tab图标
- 中心"发布"按钮突出显示（渐变背景）

### 活动卡片
- 封面图/运动类型图标
- 标题、时间、地点、距离
- 已报名人数/总人数
- 发起人头像
- 状态标签：招募中、进行中、已结束

### 用户卡片
- 头像、昵称
- 运动类型标签
- 技能等级
- 距离
- 发起约运动按钮

### 消息气泡
- 左侧（他人）：灰色背景
- 右侧（自己）：橙色渐变背景

### 表单组件
- 圆角输入框
- 下拉选择器
- 时间选择器
- 地点选择器

## 6. Technical Approach

### 前端
- 微信小程序原生开发
- TDesign 组件库
- 地图 SDK（腾讯地图）

### 后端
- Node.js + Express 框架
- 腾讯云数据库（MySQL）存储用户、活动、消息等数据
- JWT 鉴权

### 数据库设计

#### users 用户表
```sql
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  openid VARCHAR(64) UNIQUE,
  nickname VARCHAR(50),
  avatar VARCHAR(255),
  gender INT,
  sports_prefs JSON, -- ["篮球", "跑步", "游泳"]
  skill_level INT, -- 1-5
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### activities 活动表
```sql
CREATE TABLE activities (
  id INT PRIMARY KEY AUTO_INCREMENT,
  creator_id INT,
  title VARCHAR(100),
  sport_type VARCHAR(50),
  description TEXT,
  location_name VARCHAR(200),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  start_time DATETIME,
  duration INT, -- 分钟
  max_participants INT,
  difficulty INT, -- 1-3
  status INT DEFAULT 0, -- 0-招募中 1-进行中 2-已结束
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (creator_id) REFERENCES users(id)
);
```

#### activity_participants 活动参与表
```sql
CREATE TABLE activity_participants (
  id INT PRIMARY KEY AUTO_INCREMENT,
  activity_id INT,
  user_id INT,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(activity_id, user_id)
);
```

#### messages 消息表
```sql
CREATE TABLE messages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  chat_id VARCHAR(50), -- 群聊ID或私聊ID
  sender_id INT,
  content TEXT,
  type INT, -- 0-文字 1-图片
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### chat_members 聊天成员表
```sql
CREATE TABLE chat_members (
  id INT PRIMARY KEY AUTO_INCREMENT,
  chat_id VARCHAR(50),
  user_id INT,
  last_read_at TIMESTAMP,
  UNIQUE(chat_id, user_id)
);
```

### API 接口设计

#### 用户
- POST /api/user/login - 微信登录
- GET /api/user/profile - 获取个人资料
- PUT /api/user/profile - 更新个人资料

#### 活动
- GET /api/activities - 获取活动列表
- POST /api/activities - 创建活动
- GET /api/activities/:id - 活动详情
- POST /api/activities/:id/join - 加入活动
- POST /api/activities/:id/leave - 退出活动
- GET /api/activities/nearby - 附近活动

#### 匹配
- GET /api/match/users - 匹配用户列表

#### 消息
- GET /api/chats - 获取聊天列表
- GET /api/chats/:id/messages - 获取聊天消息
- POST /api/chats/:id/messages - 发送消息

#### 运动记录
- GET /api/records - 获取运动记录
