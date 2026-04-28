// pages/index/index.js
const app = getApp();

const sportsMap = {
  '篮球': { icon: '🏀', color: '#FF6B35' },
  '足球': { icon: '⚽', color: '#00B894' },
  '羽毛球': { icon: '🏸', color: '#6C5CE7' },
  '乒乓球': { icon: '🏓', color: '#FDCB6E' },
  '网球': { icon: '🎾', color: '#00CEC9' },
  '游泳': { icon: '🏊', color: '#0984E3' },
  '跑步': { icon: '🏃', color: '#E17055' },
  '健身': { icon: '💪', color: '#E84393' },
  '瑜伽': { icon: '🧘', color: '#A29BFE' },
  '攀岩': { icon: '🧗', color: '#74B9FF' },
  '骑行': { icon: '🚴', color: '#55A3FF' },
  '滑板': { icon: '🛹', color: '#FF7675' }
};

Page({
  data: {
    userInfo: null,
    location: null,
    nearbyActivities: [],
    matchedUsers: [],
    currentSport: null,
    sportsTypes: []
  },

  onLoad() {
    this.loadSportsTypes();
  },

  onShow() {
    this.setData({
      userInfo: app.globalData.userInfo
    });
    
    // 获取位置
    app.getLocation().then(location => {
      this.setData({ location });
      this.loadNearbyActivities(location);
      this.loadMatchedUsers(location);
    }).catch(() => {
      // 使用默认位置
      const defaultLocation = { latitude: 31.230416, longitude: 121.473701 };
      this.setData({ location: defaultLocation });
      this.loadNearbyActivities(defaultLocation);
      this.loadMatchedUsers(defaultLocation);
    });
  },

  // 加载运动类型
  async loadSportsTypes() {
    try {
      const types = await app.request({ url: '/sports/types' });
      this.setData({ sportsTypes: types });
    } catch (err) {
      console.error('加载运动类型失败', err);
    }
  },

  // 加载附近活动
  async loadNearbyActivities(location) {
    try {
      const activities = await app.request({
        url: '/activities/nearby',
        data: {
          lat: location.latitude,
          lng: location.longitude,
          radius: 10000,
          limit: 5
        }
      });
      
      const formattedActivities = activities.map(a => ({
        ...a,
        sportInfo: sportsMap[a.sport_type] || { icon: '🏃', color: '#666' },
        startTime: this.formatTime(a.start_time),
        distanceText: this.formatDistance(a.distance)
      }));
      
      this.setData({ nearbyActivities: formattedActivities });
    } catch (err) {
      console.error('加载附近活动失败', err);
    }
  },

  // 加载匹配用户
  async loadMatchedUsers(location) {
    try {
      const users = await app.request({
        url: '/match/users',
        data: {
          lat: location.latitude,
          lng: location.longitude,
          limit: 5
        }
      });
      
      const formattedUsers = users.map(u => ({
        ...u,
        distanceText: this.formatDistance(u.distance)
      }));
      
      this.setData({ matchedUsers: formattedUsers });
    } catch (err) {
      console.error('加载匹配用户失败', err);
    }
  },

  // 选择运动类型
  selectSport(e) {
    const sport = e.currentTarget.dataset.sport;
    const currentSport = this.data.currentSport === sport ? null : sport;
    this.setData({ currentSport });
  },

  // 格式化距离
  formatDistance(meters) {
    if (!meters) return '';
    if (meters < 1000) {
      return `${meters}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
  },

  // 格式化时间
  formatTime(timeStr) {
    const date = new Date(timeStr);
    const now = new Date();
    const diff = date - now;
    
    if (diff < 0) return '已结束';
    if (diff < 86400000) return '今天';
    if (diff < 172800000) return '明天';
    
    return `${date.getMonth() + 1}月${date.getDate()}日`;
  },

  // 跳转到活动详情
  goToActivity(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/activity-detail/activity-detail?id=${id}`
    });
  },

  // 跳转到用户详情
  goToUserDetail(e) {
    const userId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/match-users/match-users?userId=${userId}`
    });
  },

  // 查看更多匹配用户
  viewMoreMatches() {
    wx.navigateTo({
      url: '/pages/match-users/match-users'
    });
  },

  // 查看更多活动
  viewMoreActivities() {
    wx.switchTab({
      url: '/pages/discover/discover'
    });
  }
});
