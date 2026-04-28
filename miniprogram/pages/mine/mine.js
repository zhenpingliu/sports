// pages/mine/mine.js
const app = getApp();

Page({
  data: {
    userInfo: null,
    stats: null,
    menuItems: [
      { id: 'records', icon: '📊', title: '运动记录', subtitle: '查看运动历史' },
      { id: 'activities', icon: '🏆', title: '我的活动', subtitle: '参与的活动' },
      { id: 'favorites', icon: '❤️', title: '我的收藏', subtitle: '收藏的活动' },
      { id: 'settings', icon: '⚙️', title: '设置', subtitle: '应用设置' }
    ]
  },

  onShow() {
    this.setData({
      userInfo: app.globalData.userInfo
    });
    this.loadStats();
  },

  async loadStats() {
    try {
      const data = await app.request({ url: '/records' });
      this.setData({ stats: data.stats });
    } catch (err) {
      console.error('加载统计数据失败', err);
    }
  },

  goToProfile() {
    wx.navigateTo({
      url: '/pages/profile-edit/profile-edit'
    });
  },

  goToPage(e) {
    const id = e.currentTarget.dataset.id;
    switch (id) {
      case 'records':
        wx.navigateTo({ url: '/pages/records/records' });
        break;
      case 'activities':
        wx.showToast({ title: '功能开发中', icon: 'none' });
        break;
      case 'favorites':
        wx.showToast({ title: '功能开发中', icon: 'none' });
        break;
      case 'settings':
        wx.showToast({ title: '功能开发中', icon: 'none' });
        break;
    }
  }
});
