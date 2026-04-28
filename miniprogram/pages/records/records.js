// pages/records/records.js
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
    records: [],
    stats: null,
    loading: false
  },

  onLoad() {
    this.loadRecords();
  },

  onShow() {
    this.loadRecords();
  },

  async loadRecords() {
    this.setData({ loading: true });
    try {
      const data = await app.request({ url: '/records' });
      const records = (data.records || []).map(r => ({
        ...r,
        sportInfo: sportsMap[r.sport_type] || { icon: '🏃', color: '#666' },
        dateText: this.formatDate(r.record_date)
      }));
      this.setData({ records, stats: data.stats, loading: false });
    } catch (err) {
      console.error('加载运动记录失败', err);
      this.setData({ loading: false });
    }
  },

  formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;

    if (diff < 86400000) return '今天';
    if (diff < 172800000) return '昨天';
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`;

    return `${date.getMonth() + 1}月${date.getDate()}日`;
  }
});
