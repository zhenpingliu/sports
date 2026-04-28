// app.js
const API_BASE_URL = 'http://localhost:3000/api';

App({
  globalData: {
    userInfo: null,
    token: null,
    location: null
  },
  
  // API请求封装
  request(options) {
    return new Promise((resolve, reject) => {
      const token = wx.getStorageSync('token');
      
      wx.request({
        url: `${API_BASE_URL}${options.url}`,
        method: options.method || 'GET',
        data: options.data,
        header: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        success: (res) => {
          if (res.data.code === 0) {
            resolve(res.data.data);
          } else if (res.data.code === 401) {
            // token无效，重新登录
            this.checkLogin();
            reject(res.data.message);
          } else {
            wx.showToast({
              title: res.data.message || '请求失败',
              icon: 'none'
            });
            reject(res.data.message);
          }
        },
        fail: (err) => {
          wx.showToast({
            title: '网络请求失败',
            icon: 'none'
          });
          reject(err);
        }
      });
    });
  },
  
  // 微信登录
  login() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            this.request({
              url: '/user/login',
              method: 'POST',
              data: { code: res.code }
            }).then(data => {
              this.globalData.token = data.token;
              this.globalData.userInfo = data.user;
              wx.setStorageSync('token', data.token);
              wx.setStorageSync('userInfo', data.user);
              resolve(data);
            }).catch(reject);
          } else {
            reject('登录失败');
          }
        },
        fail: reject
      });
    });
  },
  
  // 检查登录状态
  checkLogin() {
    const token = wx.getStorageSync('token');
    const userInfo = wx.getStorageSync('userInfo');
    
    if (token && userInfo) {
      this.globalData.token = token;
      this.globalData.userInfo = userInfo;
      return true;
    }
    return false;
  },
  
  // 获取当前位置
  getLocation() {
    return new Promise((resolve, reject) => {
      wx.getLocation({
        type: 'gcj02',
        success: (res) => {
          this.globalData.location = {
            latitude: res.latitude,
            longitude: res.longitude
          };
          resolve(this.globalData.location);
        },
        fail: (err) => {
          wx.showToast({
            title: '获取位置失败',
            icon: 'none'
          });
          reject(err);
        }
      });
    });
  },
  
  onLaunch() {
    // 检查登录状态
    if (!this.checkLogin()) {
      // 需要登录
      this.login().catch(console.error);
    }
    
    // 获取位置权限
    wx.getSetting({
      success: (res) => {
        if (!res.authSetting['scope.userLocation']) {
          wx.authorize({
            scope: 'scope.userLocation',
            fail: () => {
              console.log('位置权限获取失败');
            }
          });
        }
      }
    });
  }
});
