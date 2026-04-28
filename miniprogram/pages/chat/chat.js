// pages/chat/chat.js
const app = getApp();

Page({
  data: {
    chatId: '',
    title: '聊天',
    messages: [],
    inputValue: '',
    userId: null,
    scrollTop: 0
  },

  onLoad(options) {
    this.setData({
      chatId: options.chatId,
      title: options.title || '聊天'
    });
    wx.setNavigationBarTitle({ title: this.title });
    
    const userInfo = app.globalData.userInfo;
    if (userInfo) {
      this.setData({ userId: userInfo.id });
    }
    
    this.loadMessages();
  },

  onShow() {
    // 定时刷新消息
    if (this.interval) return;
    this.interval = setInterval(() => {
      this.loadMessages(true);
    }, 5000);
  },

  onHide() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  },

  onUnload() {
    if (this.interval) {
      clearInterval(this.interval);
    }
  },

  async loadMessages(isSilent = false) {
    try {
      const messages = await app.request({
        url: `/chats/${this.data.chatId}/messages`
      });
      this.setData({ messages });
    } catch (err) {
      if (!isSilent) {
        console.error('加载消息失败', err);
      }
    }
  },

  onInput(e) {
    this.setData({ inputValue: e.detail.value });
  },

  async sendMessage() {
    const content = this.data.inputValue.trim();
    if (!content) return;

    this.setData({ inputValue: '' });

    try {
      const message = await app.request({
        url: `/chats/${this.data.chatId}/messages`,
        method: 'POST',
        data: { content }
      });
      
      this.setData({
        messages: [...this.data.messages, message],
        scrollTop: this.data.scrollTop + 1000
      });
    } catch (err) {
      console.error('发送消息失败', err);
      this.setData({ inputValue: content });
    }
  },

  formatTime(timeStr) {
    if (!timeStr) return '';
    const date = new Date(timeStr);
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }
});
