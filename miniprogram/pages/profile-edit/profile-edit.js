// pages/profile-edit/profile-edit.js
const app = getApp();

Page({
  data: {
    sportsTypes: [],
    formData: {
      nickname: '',
      avatar: '',
      gender: 0,
      sports_prefs: [],
      skill_level: 1
    },
    errors: {}
  },

  onLoad() {
    this.loadSportsTypes();
    this.loadProfile();
  },

  async loadSportsTypes() {
    try {
      const types = await app.request({ url: '/sports/types' });
      this.setData({ sportsTypes: types });
    } catch (err) {
      console.error('加载运动类型失败', err);
    }
  },

  loadProfile() {
    const userInfo = app.globalData.userInfo;
    if (userInfo) {
      this.setData({
        formData: {
          nickname: userInfo.nickname || '',
          avatar: userInfo.avatar || '',
          gender: userInfo.gender || 0,
          sports_prefs: userInfo.sports_prefs || [],
          skill_level: userInfo.skill_level || 1
        }
      });
    }
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({
      [`formData.${field}`]: e.detail.value
    });
  },

  setGender(e) {
    const gender = e.currentTarget.dataset.value;
    this.setData({
      'formData.gender': gender
    });
  },

  setSkillLevel(e) {
    const level = e.currentTarget.dataset.value;
    this.setData({
      'formData.skill_level': level
    });
  },

  toggleSport(e) {
    const sport = e.currentTarget.dataset.sport;
    const sports = [...this.data.formData.sports_prefs];
    const index = sports.indexOf(sport);
    
    if (index > -1) {
      sports.splice(index, 1);
    } else {
      sports.push(sport);
    }
    
    this.setData({
      'formData.sports_prefs': sports
    });
  },

  chooseAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        // 实际项目中需要上传到服务器
        this.setData({
          'formData.avatar': tempFilePath
        });
      }
    });
  },

  async saveProfile() {
    wx.showLoading({ title: '保存中...' });
    try {
      await app.request({
        url: '/user/profile',
        method: 'PUT',
        data: this.data.formData
      });
      
      // 更新全局用户信息
      app.globalData.userInfo = {
        ...app.globalData.userInfo,
        ...this.data.formData
      };
      wx.setStorageSync('userInfo', app.globalData.userInfo);
      
      wx.hideLoading();
      wx.showToast({
        title: '保存成功！',
        icon: 'success'
      });
      
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (err) {
      wx.hideLoading();
      console.error('保存失败', err);
    }
  }
});
