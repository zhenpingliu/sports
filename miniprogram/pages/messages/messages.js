// pages/messages/messages.js
const app = getApp();

Page({
  data: {
    chats: [],
    loading: false
  },

  onShow() {
    this.loadChats();
  },

  async loadChats() {
    this.setData({ loading: true });
    try {
      const chats = await app.request({ url: '/chats' });
      this.setData({ chats, loading: false });
    } catch (err) {
      console.error('加载消息列表失败', err);
      this.setData({ loading: false });
    }
  },

  goToChat(e) {
    const chatId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/chat/chat?chatId=${chatId}`
    });
  },

  formatTime(timeStr) {
    if (!timeStr) return '';
    const date = new Date(timeStr);
    const now = new Date();
    const diff = now - date;

    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`;

    return `${date.getMonth() + 1}-${date.getDate()}`;
  }
});
