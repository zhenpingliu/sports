// pages/match-users/match-users.js
const app = getApp();

Page({
  data: {
    users: [],
    loading: false,
    currentUser: null,
    location: null
  },

  onLoad(options) {
    if (options.userId) {
      this.loadUserDetail(options.userId);
    } else {
      this.loadAllMatches();
    }
  },

  onShow() {
    if (!this.data.currentUser) {
      this.loadAllMatches();
    }
  },

  async loadAllMatches() {
    this.setData({ loading: true });
    try {
      const location = app.globalData.location || { latitude: 31.230416, longitude: 121.473701 };
      this.setData({ location });
      
      const users = await app.request({
        url: '/match/users',
        data: {
          lat: location.latitude,
          lng: location.longitude,
          limit: 20
        }
      });

      this.setData({ users, loading: false });
    } catch (err) {
      console.error('加载匹配用户失败', err);
      this.setData({ loading: false });
    }
  },

  async loadUserDetail(userId) {
    this.setData({ loading: true });
    try {
      const users = await app.request({
        url: '/match/users',
        data: { limit: 50 }
      });
      const user = users.find(u => u.id === parseInt(userId));
      this.setData({ currentUser: user, loading: false });
    } catch (err) {
      console.error('加载用户详情失败', err);
      this.setData({ loading: false });
    }
  },

  formatDistance(meters) {
    if (!meters) return '';
    if (meters < 1000) return `${meters}m`;
    return `${(meters / 1000).toFixed(1)}km`;
  },

  async startChat() {
    const userId = this.data.currentUser?.id;
    if (!userId) return;

    wx.showLoading({ title: '创建聊天...' });
    try {
      const result = await app.request({
        url: '/chats/private',
        method: 'POST',
        data: { user_id: userId }
      });
      wx.hideLoading();
      wx.navigateTo({
        url: `/pages/chat/chat?chatId=${result.chat_id}`
      });
    } catch (err) {
      wx.hideLoading();
    }
  },

  async inviteToActivity() {
    wx.showToast({ title: '功能开发中', icon: 'none' });
  }
});
