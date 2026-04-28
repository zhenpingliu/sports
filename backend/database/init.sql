-- SportPal 数据库初始化脚本

CREATE DATABASE IF NOT EXISTS sportpal DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE sportpal;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  openid VARCHAR(64) UNIQUE COMMENT '微信openid',
  nickname VARCHAR(50) COMMENT '昵称',
  avatar VARCHAR(255) COMMENT '头像URL',
  gender INT DEFAULT 0 COMMENT '性别 0-未知 1-男 2-女',
  sports_prefs JSON COMMENT '运动偏好JSON数组',
  skill_level INT DEFAULT 1 COMMENT '技能等级 1-5',
  latitude DECIMAL(10, 8) COMMENT '纬度',
  longitude DECIMAL(11, 8) COMMENT '经度',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 活动表
CREATE TABLE IF NOT EXISTS activities (
  id INT PRIMARY KEY AUTO_INCREMENT,
  creator_id INT NOT NULL,
  title VARCHAR(100) NOT NULL COMMENT '活动标题',
  sport_type VARCHAR(50) NOT NULL COMMENT '运动类型',
  description TEXT COMMENT '活动描述',
  location_name VARCHAR(200) COMMENT '地点名称',
  latitude DECIMAL(10, 8) COMMENT '纬度',
  longitude DECIMAL(11, 8) COMMENT '经度',
  start_time DATETIME NOT NULL COMMENT '开始时间',
  duration INT DEFAULT 120 COMMENT '持续时间(分钟)',
  max_participants INT DEFAULT 10 COMMENT '最大参与人数',
  difficulty INT DEFAULT 1 COMMENT '难度 1-简单 2-中等 3-困难',
  status INT DEFAULT 0 COMMENT '状态 0-招募中 1-进行中 2-已结束',
  cover_image VARCHAR(255) COMMENT '封面图',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 活动参与表
CREATE TABLE IF NOT EXISTS activity_participants (
  id INT PRIMARY KEY AUTO_INCREMENT,
  activity_id INT NOT NULL,
  user_id INT NOT NULL,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_participation (activity_id, user_id),
  FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 聊天消息表
CREATE TABLE IF NOT EXISTS messages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  chat_id VARCHAR(50) NOT NULL COMMENT '聊天ID(群聊或私聊)',
  sender_id INT NOT NULL,
  content TEXT NOT NULL COMMENT '消息内容',
  type INT DEFAULT 0 COMMENT '类型 0-文字 1-图片',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_chat_created (chat_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 聊天成员表
CREATE TABLE IF NOT EXISTS chat_members (
  id INT PRIMARY KEY AUTO_INCREMENT,
  chat_id VARCHAR(50) NOT NULL,
  user_id INT NOT NULL,
  last_read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_chat_member (chat_id, user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_chat_id (chat_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 运动记录表
CREATE TABLE IF NOT EXISTS sports_records (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  activity_id INT COMMENT '关联的活动ID',
  sport_type VARCHAR(50) NOT NULL,
  duration INT COMMENT '运动时长(分钟)',
  record_date DATE NOT NULL,
  notes TEXT COMMENT '备注',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 插入测试数据
INSERT INTO users (openid, nickname, avatar, gender, sports_prefs, skill_level, latitude, longitude) VALUES
('test_openid_1', '运动达人小王', 'https://api.dicebear.com/7.x/avataaars/svg?seed=wang', 1, '["篮球", "跑步"]', 3, 31.230416, 121.473701),
('test_openid_2', '健身女神Lisa', 'https://api.dicebear.com/7.x/avataaars/svg?seed=lisa', 2, '["健身", "瑜伽"]', 4, 31.235416, 121.478701),
('test_openid_3', '游泳健将Tom', 'https://api.dicebear.com/7.x/avataaars/svg?seed=tom', 1, '["游泳", "跑步"]', 2, 31.225416, 121.468701),
('test_openid_4', '足球小子Mike', 'https://api.dicebear.com/7.x/avataaars/svg?seed=mike', 1, '["足球", "篮球"]', 5, 31.240416, 121.483701);

INSERT INTO activities (creator_id, title, sport_type, description, location_name, latitude, longitude, start_time, duration, max_participants, difficulty, status) VALUES
(1, '周末篮球友谊赛', '篮球', '寻找篮球爱好者，周末来一场友谊赛！新手老手都可以参与', '上海体育馆', 31.231416, 121.474701, DATE_ADD(NOW(), INTERVAL 2 DAY), 120, 10, 2, 0),
(2, '晨跑爱好者集合', '跑步', '每天早上7点相约滨江步道，一起晨跑打卡', '浦东滨江步道', 31.236416, 121.479701, DATE_ADD(NOW(), INTERVAL 1 DAY), 60, 20, 1, 0),
(3, '游泳教学活动', '游泳', '专业教练指导，适合初学者报名', '东方体育中心', 31.226416, 121.469701, DATE_ADD(NOW(), INTERVAL 3 DAY), 90, 8, 1, 0),
(1, '周末足球对抗赛', '足球', '5v5足球对抗赛，等你来战！', '徐家汇公园足球场', 31.241416, 121.484701, DATE_ADD(NOW(), INTERVAL 5 DAY), 90, 12, 2, 0);

INSERT INTO activity_participants (activity_id, user_id) VALUES
(1, 2), (1, 3),
(2, 1), (2, 3),
(3, 2);

INSERT INTO sports_records (user_id, activity_id, sport_type, duration, record_date, notes) VALUES
(1, 1, '篮球', 120, DATE_SUB(CURDATE(), INTERVAL 7 DAY), '第一次参加篮球活动'),
(1, NULL, '跑步', 45, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '独自夜跑'),
(2, 3, '瑜伽', 60, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '瑜伽课程');
