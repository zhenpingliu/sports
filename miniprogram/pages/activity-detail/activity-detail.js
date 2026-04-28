// pages/activity-detail/activity-detail.js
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
    activityId: null,
    activity: null,
    participants: [],
    isJoined: false,
    loading: true
  },

  onLoad(options) {
    this.setData({ activityId: options.id });
    this.loadActivityDetail();
  },

  async loadActivityDetail() {
    this.setData({ loading: true });
    try {
      const userId = app.globalData.userInfo?.id;
      const activity = await app.request({
        url: `/activities/${this.data.activityId}`,
        data: { user_id: userId }
      });

      const sportInfo = sportsMap[activity.sport_type] || { icon: '🏃', color: '#666' };

      this.setData({
        activity: {
          ...activity,
          sportInfo,
          startDate: this.formatDate(activity.start_time),
          startTime: this.formatTime(activity.start_time),
          durationText: `${activity.duration || 120}分钟`,
          difficultyText: ['简单', '中等', '困难'][activity.difficulty - 1] || '简单'
        },
        participants: activity.participants || [],
        isJoined: activity.is_joined,
        loading: false
      });
    } catch (err) {
      console.error('加载活动详情失败', err);
      this.setData({ loading: false });
    }
  },

  formatDate(timeStr) {
    const date = new Date(timeStr);
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
  },

  formatTime(timeStr) {
    const date = new Date(timeStr);
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  },

  async joinActivity() {
    wx.showLoading({ title: '加入中...' });
    try {
      await app.request({
        url: `/activities/${this.data.activityId}/join`,
        method: 'POST'
      });
      wx.hideLoading();
      wx.showToast({ title: '加入成功！', icon: 'success' });
      this.loadActivityDetail();
    } catch (err) {
      wx.hideLoading();
    }
  },

  async leaveActivity() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出这个活动吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '退出中...' });
          try {
            await app.request({
              url: `/activities/${this.data.activityId}/leave`,
              method: 'POST'
            });
            wx.hideLoading();
            wx.showToast({ title: '已退出', icon: 'success' });
            this.loadActivityDetail();
          } catch (err) {
            wx.hideLoading();
          }
        }
      }
    });
  },

  goToChat() {
    const chatId = `activity_${this.data.activityId}`;
    wx.navigateTo({
      url: `/pages/chat/chat?chatId=${chatId}&title=${this.data.activity.title}`
    });
  },

  openLocation() {
    const { activity } = this.data;
    if (activity.latitude && activity.longitude) {
      wx.openLocation({
        latitude: parseFloat(activity.latitude),
        longitude: parseFloat(activity.longitude),
        name: activity.location_name,
        address: activity.location_name
      });
    }
  },

  goToUserProfile(e) {
    const userId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/match-users/match-users?userId=${userId}`
    });
  }
});
