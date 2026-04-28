const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const jwt = require('jsonwebtoken');
const { WXBizDataCrypt } = require('wx-js-utils');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'sportpal_secret';

// 中间件
app.use(cors());
app.use(express.json());

// 数据库连接池
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'sportpal',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// 验证token中间件
const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ code: 401, message: '未登录' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    return res.status(401).json({ code: 401, message: 'token无效' });
  }
};

// 获取数据库连接
const getConnection = async () => {
  return await pool.getConnection();
};

// 计算距离（米）
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// ==================== 用户接口 ====================

// 微信登录
app.post('/api/user/login', async (req, res) => {
  try {
    const { code } = req.body;
    // 实际环境中需要调用微信接口获取openid
    // const appId = process.env.WECHAT_APPID;
    // const appSecret = process.env.WECHAT_SECRET;
    // const wxUrl = `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${appSecret}&js_code=${code}&grant_type=authorization_code`;
    
    // 模拟获取openid
    const openid = `mock_openid_${code || 'test'}`;
    
    // 查询或创建用户
    let [users] = await pool.query('SELECT * FROM users WHERE openid = ?', [openid]);
    
    if (users.length === 0) {
      const [result] = await pool.query(
        'INSERT INTO users (openid, nickname, avatar) VALUES (?, ?, ?)',
        [openid, '新用户', `https://api.dicebear.com/7.x/avataaars/svg?seed=${Date.now()}`]
      );
      [users] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
    }
    
    const user = users[0];
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
    
    res.json({
      code: 0,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          gender: user.gender,
          sports_prefs: JSON.parse(user.sports_prefs || '[]'),
          skill_level: user.skill_level,
          latitude: user.latitude,
          longitude: user.longitude
        }
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 获取用户资料
app.get('/api/user/profile', authMiddleware, async (req, res) => {
  try {
    const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [req.userId]);
    if (users.length === 0) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }
    
    const user = users[0];
    res.json({
      code: 0,
      data: {
        id: user.id,
        nickname: user.nickname,
        avatar: user.avatar,
        gender: user.gender,
        sports_prefs: JSON.parse(user.sports_prefs || '[]'),
        skill_level: user.skill_level,
        latitude: user.latitude,
        longitude: user.longitude,
        created_at: user.created_at
      }
    });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 更新用户资料
app.put('/api/user/profile', authMiddleware, async (req, res) => {
  try {
    const { nickname, avatar, gender, sports_prefs, skill_level, latitude, longitude } = req.body;
    
    await pool.query(
      `UPDATE users SET nickname = COALESCE(?, nickname),
       avatar = COALESCE(?, avatar),
       gender = COALESCE(?, gender),
       sports_prefs = COALESCE(?, sports_prefs),
       skill_level = COALESCE(?, skill_level),
       latitude = COALESCE(?, latitude),
       longitude = COALESCE(?, longitude)
       WHERE id = ?`,
      [nickname, avatar, gender, 
       sports_prefs ? JSON.stringify(sports_prefs) : null,
       skill_level, latitude, longitude, req.userId]
    );
    
    res.json({ code: 0, message: '更新成功' });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// ==================== 活动接口 ====================

// 获取活动列表
app.get('/api/activities', async (req, res) => {
  try {
    const { sport_type, status, lat, lng, limit = 20, offset = 0 } = req.query;
    
    let sql = `
      SELECT a.*, u.nickname as creator_name, u.avatar as creator_avatar,
             (SELECT COUNT(*) FROM activity_participants WHERE activity_id = a.id) as participant_count
      FROM activities a
      JOIN users u ON a.creator_id = u.id
      WHERE 1=1
    `;
    const params = [];
    
    if (sport_type) {
      sql += ' AND a.sport_type = ?';
      params.push(sport_type);
    }
    
    if (status !== undefined) {
      sql += ' AND a.status = ?';
      params.push(parseInt(status));
    } else {
      sql += ' AND a.status IN (0, 1)';
    }
    
    sql += ' ORDER BY a.start_time ASC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));
    
    const [activities] = await pool.query(sql, params);
    
    // 计算距离
    const activitiesWithDistance = activities.map(a => {
      const distance = (lat && lng && a.latitude && a.longitude)
        ? calculateDistance(parseFloat(lat), parseFloat(lng), parseFloat(a.latitude), parseFloat(a.longitude))
        : null;
      return {
        ...a,
        sports_prefs: undefined,
        distance: distance ? Math.round(distance) : null
      };
    });
    
    res.json({ code: 0, data: activitiesWithDistance });
  } catch (err) {
    console.error('Get activities error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 获取附近活动
app.get('/api/activities/nearby', async (req, res) => {
  try {
    const { lat, lng, radius = 5000, sport_type, limit = 20 } = req.query;
    
    let [activities] = await pool.query(`
      SELECT a.*, u.nickname as creator_name, u.avatar as creator_avatar,
             (SELECT COUNT(*) FROM activity_participants WHERE activity_id = a.id) as participant_count
      FROM activities a
      JOIN users u ON a.creator_id = u.id
      WHERE a.status = 0 AND a.latitude IS NOT NULL AND a.longitude IS NOT NULL
      ORDER BY a.start_time ASC
      LIMIT ?
    `, [parseInt(limit) * 2]);
    
    // 过滤距离内的活动
    if (lat && lng) {
      activities = activities
        .map(a => ({
          ...a,
          distance: Math.round(calculateDistance(parseFloat(lat), parseFloat(lng), parseFloat(a.latitude), parseFloat(a.longitude)))
        }))
        .filter(a => a.distance <= parseInt(radius));
      
      if (sport_type) {
        activities = activities.filter(a => a.sport_type === sport_type);
      }
      
      activities.sort((a, b) => a.distance - b.distance);
      activities = activities.slice(0, parseInt(limit));
    }
    
    res.json({ code: 0, data: activities });
  } catch (err) {
    console.error('Get nearby activities error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 创建活动
app.post('/api/activities', authMiddleware, async (req, res) => {
  try {
    const { title, sport_type, description, location_name, latitude, longitude, start_time, duration, max_participants, difficulty } = req.body;
    
    if (!title || !sport_type || !start_time) {
      return res.status(400).json({ code: 400, message: '缺少必填字段' });
    }
    
    const [result] = await pool.query(
      `INSERT INTO activities (creator_id, title, sport_type, description, location_name, latitude, longitude, start_time, duration, max_participants, difficulty)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.userId, title, sport_type, description, location_name, latitude, longitude, start_time, duration || 120, max_participants || 10, difficulty || 1]
    );
    
    // 自动加入创建者
    await pool.query(
      'INSERT INTO activity_participants (activity_id, user_id) VALUES (?, ?)',
      [result.insertId, req.userId]
    );
    
    // 创建活动群聊
    const chatId = `activity_${result.insertId}`;
    await pool.query(
      'INSERT INTO chat_members (chat_id, user_id) VALUES (?, ?)',
      [chatId, req.userId]
    );
    
    res.json({ code: 0, message: '创建成功', data: { id: result.insertId } });
  } catch (err) {
    console.error('Create activity error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 获取活动详情
app.get('/api/activities/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.query;
    
    const [activities] = await pool.query(`
      SELECT a.*, u.nickname as creator_name, u.avatar as creator_avatar,
             (SELECT COUNT(*) FROM activity_participants WHERE activity_id = a.id) as participant_count
      FROM activities a
      JOIN users u ON a.creator_id = u.id
      WHERE a.id = ?
    `, [id]);
    
    if (activities.length === 0) {
      return res.status(404).json({ code: 404, message: '活动不存在' });
    }
    
    // 获取参与者列表
    const [participants] = await pool.query(`
      SELECT u.id, u.nickname, u.avatar, u.skill_level, u.sports_prefs
      FROM activity_participants ap
      JOIN users u ON ap.user_id = u.id
      WHERE ap.activity_id = ?
    `, [id]);
    
    // 检查当前用户是否已参加
    let isJoined = false;
    if (user_id) {
      const [check] = await pool.query(
        'SELECT 1 FROM activity_participants WHERE activity_id = ? AND user_id = ?',
        [id, user_id]
      );
      isJoined = check.length > 0;
    }
    
    const activity = activities[0];
    res.json({
      code: 0,
      data: {
        ...activity,
        participants: participants.map(p => ({
          ...p,
          sports_prefs: JSON.parse(p.sports_prefs || '[]')
        })),
        is_joined: isJoined
      }
    });
  } catch (err) {
    console.error('Get activity error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 加入活动
app.post('/api/activities/:id/join', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    // 检查活动是否存在
    const [activities] = await pool.query('SELECT * FROM activities WHERE id = ?', [id]);
    if (activities.length === 0) {
      return res.status(404).json({ code: 404, message: '活动不存在' });
    }
    
    const activity = activities[0];
    
    // 检查人数
    const [count] = await pool.query(
      'SELECT COUNT(*) as cnt FROM activity_participants WHERE activity_id = ?',
      [id]
    );
    
    if (count[0].cnt >= activity.max_participants) {
      return res.status(400).json({ code: 400, message: '活动人数已满' });
    }
    
    // 加入活动
    try {
      await pool.query(
        'INSERT INTO activity_participants (activity_id, user_id) VALUES (?, ?)',
        [id, req.userId]
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ code: 400, message: '您已加入该活动' });
      }
      throw err;
    }
    
    // 加入活动群聊
    const chatId = `activity_${id}`;
    try {
      await pool.query(
        'INSERT INTO chat_members (chat_id, user_id) VALUES (?, ?)',
        [chatId, req.userId]
      );
    } catch (err) {
      // 忽略已存在的错误
    }
    
    res.json({ code: 0, message: '加入成功' });
  } catch (err) {
    console.error('Join activity error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 退出活动
app.post('/api/activities/:id/leave', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    // 不能退出自己创建的活动
    const [activities] = await pool.query('SELECT * FROM activities WHERE id = ?', [id]);
    if (activities.length > 0 && activities[0].creator_id === req.userId) {
      return res.status(400).json({ code: 400, message: '创建者不能退出活动' });
    }
    
    await pool.query(
      'DELETE FROM activity_participants WHERE activity_id = ? AND user_id = ?',
      [id, req.userId]
    );
    
    // 从活动群聊中移除
    const chatId = `activity_${id}`;
    await pool.query(
      'DELETE FROM chat_members WHERE chat_id = ? AND user_id = ?',
      [chatId, req.userId]
    );
    
    res.json({ code: 0, message: '已退出活动' });
  } catch (err) {
    console.error('Leave activity error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// ==================== 匹配接口 ====================

// 获取匹配用户
app.get('/api/match/users', authMiddleware, async (req, res) => {
  try {
    const { sport_type, lat, lng, radius = 10000, limit = 20 } = req.query;
    
    // 获取当前用户信息
    const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [req.userId]);
    if (users.length === 0) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }
    
    const currentUser = users[0];
    const mySports = JSON.parse(currentUser.sports_prefs || '[]');
    
    let sql = `
      SELECT id, nickname, avatar, gender, sports_prefs, skill_level, latitude, longitude
      FROM users
      WHERE id != ? AND latitude IS NOT NULL AND longitude IS NOT NULL
    `;
    const params = [req.userId];
    
    if (sport_type) {
      sql = `
        SELECT id, nickname, avatar, gender, sports_prefs, skill_level, latitude, longitude
        FROM users
        WHERE id != ? AND latitude IS NOT NULL AND longitude IS NOT NULL
        AND JSON_CONTAINS(sports_prefs, ?)
      `;
      params.push(JSON.stringify(sport_type));
    }
    
    const [matchedUsers] = await pool.query(sql, params);
    
    // 计算匹配度并过滤距离
    const result = matchedUsers
      .map(u => {
        const theirSports = JSON.parse(u.sports_prefs || '[]');
        // 计算运动类型匹配度
        const commonSports = mySports.filter(s => theirSports.includes(s));
        const matchScore = mySports.length > 0 ? commonSports.length / mySports.length : 0;
        
        // 计算距离
        const distance = (lat && lng && u.latitude && u.longlong)
          ? calculateDistance(parseFloat(lat), parseFloat(lng), parseFloat(u.latitude), parseFloat(u.longitude))
          : (currentUser.latitude && currentUser.longitude && u.latitude && u.longitude)
            ? calculateDistance(parseFloat(currentUser.latitude), parseFloat(currentUser.longitude), parseFloat(u.latitude), parseFloat(u.longitude))
            : null;
        
        return {
          ...u,
          sports_prefs: theirSports,
          match_score: Math.round(matchScore * 100),
          distance: distance ? Math.round(distance) : null
        };
      })
      .filter(u => !radius || (u.distance && u.distance <= parseInt(radius)))
      .sort((a, b) => b.match_score - a.match_score)
      .slice(0, parseInt(limit));
    
    res.json({ code: 0, data: result });
  } catch (err) {
    console.error('Match users error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// ==================== 消息接口 ====================

// 获取聊天列表
app.get('/api/chats', authMiddleware, async (req, res) => {
  try {
    // 获取用户参与的所有聊天
    const [chats] = await pool.query(`
      SELECT cm.chat_id, cm.last_read_at,
             (SELECT content FROM messages WHERE chat_id = cm.chat_id ORDER BY created_at DESC LIMIT 1) as last_message,
             (SELECT created_at FROM messages WHERE chat_id = cm.chat_id ORDER BY created_at DESC LIMIT 1) as last_message_time,
             (SELECT COUNT(*) FROM messages WHERE chat_id = cm.chat_id AND created_at > cm.last_read_at) as unread_count
      FROM chat_members cm
      WHERE cm.user_id = ?
      ORDER BY last_message_time DESC
    `, [req.userId]);
    
    // 获取聊天详情
    const chatList = await Promise.all(chats.map(async (chat) => {
      let title = '群聊';
      let avatar = '';
      let type = 'group';
      
      if (chat.chat_id.startsWith('activity_')) {
        const activityId = chat.chat_id.replace('activity_', '');
        const [activities] = await pool.query('SELECT title, status FROM activities WHERE id = ?', [activityId]);
        if (activities.length > 0) {
          title = activities[0].title;
          type = 'activity';
        }
      } else if (chat.chat_id.startsWith('private_')) {
        const parts = chat.chat_id.replace('private_', '').split('_');
        const otherId = parts.find(id => parseInt(id) !== req.userId);
        if (otherId) {
          const [otherUsers] = await pool.query('SELECT nickname, avatar FROM users WHERE id = ?', [otherId]);
          if (otherUsers.length > 0) {
            title = otherUsers[0].nickname;
            avatar = otherUsers[0].avatar;
            type = 'private';
          }
        }
      }
      
      return {
        chat_id: chat.chat_id,
        title,
        avatar,
        type,
        last_message: chat.last_message,
        last_message_time: chat.last_message_time,
        unread_count: chat.unread_count
      };
    }));
    
    res.json({ code: 0, data: chatList });
  } catch (err) {
    console.error('Get chats error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 获取聊天消息
app.get('/api/chats/:chatId/messages', authMiddleware, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { limit = 20, before } = req.query;
    
    let sql = `
      SELECT m.*, u.nickname, u.avatar
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.chat_id = ?
    `;
    const params = [chatId];
    
    if (before) {
      sql += ' AND m.id < ?';
      params.push(parseInt(before));
    }
    
    sql += ' ORDER BY m.created_at DESC LIMIT ?';
    params.push(parseInt(limit));
    
    const [messages] = await pool.query(sql, params);
    
    // 更新已读时间
    await pool.query(
      'UPDATE chat_members SET last_read_at = NOW() WHERE chat_id = ? AND user_id = ?',
      [chatId, req.userId]
    );
    
    res.json({ code: 0, data: messages.reverse() });
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 发送消息
app.post('/api/chats/:chatId/messages', authMiddleware, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { content, type = 0 } = req.body;
    
    if (!content) {
      return res.status(400).json({ code: 400, message: '消息内容不能为空' });
    }
    
    // 检查是否是聊天成员
    const [members] = await pool.query(
      'SELECT 1 FROM chat_members WHERE chat_id = ? AND user_id = ?',
      [chatId, req.userId]
    );
    
    if (members.length === 0) {
      return res.status(403).json({ code: 403, message: '您不是该聊天成员' });
    }
    
    const [result] = await pool.query(
      'INSERT INTO messages (chat_id, sender_id, content, type) VALUES (?, ?, ?, ?)',
      [chatId, req.userId, content, type]
    );
    
    // 获取发送的消息详情
    const [messages] = await pool.query(`
      SELECT m.*, u.nickname, u.avatar
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.id = ?
    `, [result.insertId]);
    
    res.json({ code: 0, data: messages[0] });
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 创建私聊
app.post('/api/chats/private', authMiddleware, async (req, res) => {
  try {
    const { user_id } = req.body;
    
    if (!user_id || user_id === req.userId) {
      return res.status(400).json({ code: 400, message: '无效的用户' });
    }
    
    const chatId = `private_${Math.min(req.userId, user_id)}_${Math.max(req.userId, user_id)}`;
    
    // 确保双方都在聊天中
    await pool.query(
      'INSERT IGNORE INTO chat_members (chat_id, user_id) VALUES (?, ?)',
      [chatId, req.userId]
    );
    await pool.query(
      'INSERT IGNORE INTO chat_members (chat_id, user_id) VALUES (?, ?)',
      [chatId, user_id]
    );
    
    res.json({ code: 0, data: { chat_id: chatId } });
  } catch (err) {
    console.error('Create private chat error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// ==================== 运动记录接口 ====================

// 获取运动记录
app.get('/api/records', authMiddleware, async (req, res) => {
  try {
    const { limit = 30 } = req.query;
    
    const [records] = await pool.query(`
      SELECT r.*, a.title as activity_title
      FROM sports_records r
      LEFT JOIN activities a ON r.activity_id = a.id
      WHERE r.user_id = ?
      ORDER BY r.record_date DESC
      LIMIT ?
    `, [req.userId, parseInt(limit)]);
    
    // 统计信息
    const [stats] = await pool.query(`
      SELECT 
        COUNT(*) as total_count,
        SUM(duration) as total_duration,
        COUNT(DISTINCT sport_type) as sport_types
      FROM sports_records
      WHERE user_id = ?
    `, [req.userId]);
    
    res.json({
      code: 0,
      data: {
        records,
        stats: {
          total_count: stats[0].total_count || 0,
          total_duration: stats[0].total_duration || 0,
          sport_types: stats[0].sport_types || 0
        }
      }
    });
  } catch (err) {
    console.error('Get records error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 添加运动记录
app.post('/api/records', authMiddleware, async (req, res) => {
  try {
    const { sport_type, duration, record_date, notes, activity_id } = req.body;
    
    if (!sport_type || !record_date) {
      return res.status(400).json({ code: 400, message: '缺少必填字段' });
    }
    
    const [result] = await pool.query(
      'INSERT INTO sports_records (user_id, activity_id, sport_type, duration, record_date, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [req.userId, activity_id || null, sport_type, duration || 0, record_date, notes]
    );
    
    res.json({ code: 0, message: '添加成功', data: { id: result.insertId } });
  } catch (err) {
    console.error('Add record error:', err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 获取运动类型列表
app.get('/api/sports/types', (req, res) => {
  const sports = [
    { value: '篮球', icon: '🏀', color: '#FF6B35' },
    { value: '足球', icon: '⚽', color: '#00B894' },
    { value: '羽毛球', icon: '🏸', color: '#6C5CE7' },
    { value: '乒乓球', icon: '🏓', color: '#FDCB6E' },
    { value: '网球', icon: '🎾', color: '#00CEC9' },
    { value: '游泳', icon: '🏊', color: '#0984E3' },
    { value: '跑步', icon: '🏃', color: '#E17055' },
    { value: '健身', icon: '💪', color: '#E84393' },
    { value: '瑜伽', icon: '🧘', color: '#A29BFE' },
    { value: '攀岩', icon: '🧗', color: '#74B9FF' },
    { value: '骑行', icon: '🚴', color: '#55A3FF' },
    { value: '滑板', icon: '🛹', color: '#FF7675' }
  ];
  res.json({ code: 0, data: sports });
});

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ code: 0, message: '服务正常运行', timestamp: new Date().toISOString() });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`SportPal Backend running on port ${PORT}`);
});
