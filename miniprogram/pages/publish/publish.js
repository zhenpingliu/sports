// pages/publish/publish.js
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
    sportsTypes: [],
    formData: {
      title: '',
      sport_type: '',
      description: '',
      location_name: '',
      latitude: null,
      longitude: null,
      start_date: '',
      start_time: '',
      duration: 120,
      max_participants: 10,
      difficulty: 1
    },
    errors: {}
  },

  onLoad() {
    this.loadSportsTypes();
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

  // 输入处理
  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({
      [`formData.${field}`]: e.detail.value
    });
  },

  // 选择运动类型
  selectSport(e) {
    const sport = e.currentTarget.dataset.sport;
    this.setData({
      'formData.sport_type': sport
    });
  },

  // 选择日期
  onDateChange(e) {
    this.setData({
      'formData.start_date': e.detail.value
    });
  },

  // 选择时间
  onTimeChange(e) {
    this.setData({
      'formData.start_time': e.detail.value
    });
  },

  // 选择位置
  chooseLocation() {
    wx.chooseLocation({
      success: (res) => {
        this.setData({
          'formData.location_name': res.name || res.address,
          'formData.latitude': res.latitude,
          'formData.longitude': res.longitude
        });
      }
    });
  },

  // 设置时长
  setDuration(e) {
    const duration = e.currentTarget.dataset.value;
    this.setData({
      'formData.duration': duration
    });
  },

  // 设置人数
  setParticipants(e) {
    const count = e.currentTarget.dataset.value;
    this.setData({
      'formData.max_participants': count
    });
  },

  // 设置难度
  setDifficulty(e) {
    const difficulty = e.currentTarget.dataset.value;
    this.setData({
      'formData.difficulty': difficulty
    });
  },

  // 表单验证
  validate() {
    const { formData } = this.data;
    const errors = {};

    if (!formData.title.trim()) {
      errors.title = '请输入活动标题';
    }

    if (!formData.sport_type) {
      errors.sport_type = '请选择运动类型';
    }

    if (!formData.start_date) {
      errors.start_date = '请选择活动日期';
    }

    if (!formData.start_time) {
      errors.start_time = '请选择开始时间';
    }

    this.setData({ errors });
    return Object.keys(errors).length === 0;
  },

  // 提交活动
  async submitActivity() {
    if (!this.validate()) return;

    wx.showLoading({ title: '发布中...' });

    try {
      const { formData } = this.data;
      const startTime = `${formData.start_date} ${formData.start_time}`;

      await app.request({
        url: '/activities',
        method: 'POST',
        data: {
          title: formData.title,
          sport_type: formData.sport_type,
          description: formData.description,
          location_name: formData.location_name,
          latitude: formData.latitude,
          longitude: formData.longitude,
          start_time: startTime,
          duration: formData.duration,
          max_participants: formData.max_participants,
          difficulty: formData.difficulty
        }
      });

      wx.hideLoading();
      wx.showToast({
        title: '发布成功！',
        icon: 'success'
      });

      setTimeout(() => {
        wx.switchTab({ url: '/pages/index/index' });
      }, 1500);
    } catch (err) {
      wx.hideLoading();
      console.error('发布失败', err);
    }
  }
});
