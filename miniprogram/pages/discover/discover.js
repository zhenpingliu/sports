// pages/discover/discover.js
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
    activities: [],
    sportsTypes: [],
    currentFilter: 'all',
    statusFilter: 0,
    page: 1,
    hasMore: true,
    loading: false
  },

  onLoad() {
    this.loadSportsTypes();
    this.loadActivities();
  },

  onShow() {
    this.refreshActivities();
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

  // 加载活动列表
  async loadActivities(isRefresh = false) {
    if (this.data.loading) return;
    this.setData({ loading: true });

    try {
      const params = {
        status: this.data.statusFilter,
        limit: 10,
        offset: isRefresh ? 0 : (this.data.page - 1) * 10
      };

      if (this.data.currentFilter !== 'all') {
        params.sport_type = this.data.currentFilter;
      }

      const activities = await app.request({
        url: '/activities',
        data: params
      });

      const formattedActivities = activities.map(a => ({
        ...a,
        sportInfo: sportsMap[a.sport_type] || { icon: '🏃', color: '#666' },
        startTime: this.formatTime(a.start_time),
        startDate: this.formatDate(a.start_time),
        startHour: this.formatHour(a.start_time),
        distanceText: this.formatDistance(a.distance)
      }));

      this.setData({
        activities: isRefresh ? formattedActivities : [...this.data.activities, ...formattedActivities],
        hasMore: activities.length === 10,
        loading: false
      });
    } catch (err) {
      console.error('加载活动失败', err);
      this.setData({ loading: false });
    }
  },

  // 刷新活动
  refreshActivities() {
    this.setData({ page: 1, activities: [] });
    this.loadActivities(true);
  },

  // 筛选运动类型
  filterBySport(e) {
    const sport = e.currentTarget.dataset.sport || 'all';
    this.setData({
      currentFilter: sport,
      page: 1,
      activities: []
    });
    this.loadActivities(true);
  },

  // 筛选状态
  filterByStatus(e) {
    const status = e.currentTarget.dataset.status;
    this.setData({
      statusFilter: status,
      page: 1,
      activities: []
    });
    this.loadActivities(true);
  },

  // 格式化
  formatTime(timeStr) {
    const date = new Date(timeStr);
    const now = new Date();
    const diff = date - now;

    if (diff < 0) return '已结束';
    if (diff < 86400000) return '今天';
    if (diff < 172800000) return '明天';

    return `${date.getMonth() + 1}月${date.getDate()}日`;
  },

  formatDate(timeStr) {
    const date = new Date(timeStr);
    return `${date.getMonth() + 1}-${date.getDate()}`;
  },

  formatHour(timeStr) {
    const date = new Date(timeStr);
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  },

  formatDistance(meters) {
    if (!meters) return '';
    if (meters < 1000) return `${meters}m`;
    return `${(meters / 1000).toFixed(1)}km`;
  },

  // 跳转活动详情
  goToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/activity-detail/activity-detail?id=${id}`
    });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.refreshActivities();
    wx.stopPullDownRefresh();
  },

  // 上拉加载
  onReachBottom() {
    if (this.data.hasMore) {
      this.setData({ page: this.data.page + 1 });
      this.loadActivities();
    }
  }
});
