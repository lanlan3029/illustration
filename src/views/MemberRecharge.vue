<template>
  <div class="member-recharge-container">
 

   

      <!-- 主要内容区域：左侧（当前积分+说明）和右侧（充值套餐） -->
      <div class="main-content">
        <!-- 左侧容器：当前积分和积分使用说明 -->
        <div class="left-section">
          <el-card class="points-card" shadow="hover">
            <div class="points-info">
              <div class="points-icon">
                <i class="el-icon-coin"></i>
              </div>
              <div class="points-details">
                <h3>当前积分</h3>
                <p class="points-value">
                  {{ userPoints || 0 }}
                  <img src="@/assets/logo/count.png" alt="积分" class="points-icon-img" />
                </p>
                <p class="points-tip">生成一次图片消耗 2 <img src="@/assets/logo/count.png" alt="积分" class="points-icon-small" /></p>
                <router-link to="/member/points-history" class="points-history-link">
                  {{ $t('pointsHistory.viewHistory') }} →
                </router-link>
                <router-link to="/member/generation-history" class="points-history-link">
                  {{ $t('generationHistory.viewHistory') }} →
                </router-link>
              </div>
            </div>
          </el-card>

          <el-card class="info-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <span>积分使用说明</span>
              </div>
            </template>
            <ul class="info-list">
              <li>
                <i class="el-icon-info"></i>
                <span>充值 9.9 元可获得 100 <img src="@/assets/logo/count.png" alt="积分" class="points-icon-small" /></span>
              </li>
              <li>
                <i class="el-icon-info"></i>
                <span>生成一次图片消耗 2 <img src="@/assets/logo/count.png" alt="积分" class="points-icon-small" /></span>
              </li>
              <li>
                <i class="el-icon-info"></i>
                <span><img src="@/assets/logo/count.png" alt="积分" class="points-icon-small" /> 永久有效，不会过期</span>
              </li>
              <li>
                <i class="el-icon-info"></i>
                <span>如有问题，请联系客服</span>
              </li>
            </ul>
          </el-card>
        </div>

        <!-- 右侧：充值套餐 -->
        <el-card class="recharge-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span>充值套餐</span>
            </div>
          </template>
          <div class="recharge-packages" role="radiogroup" aria-label="充值套餐">
            <!-- 限时特惠套餐 -->
            <div
              class="package-item limited-package"
              :class="{ 'active': selectedPackage === 'limited' }"
              role="radio" tabindex="0" :aria-checked="selectedPackage === 'limited'"
              @keydown.enter.prevent="selectPackage('limited')" @keydown.space.prevent="selectPackage('limited')"
              @click="selectPackage('limited')">
              <div class="limited-badge">限时特惠</div>
              <div class="package-header">
                <h3>早鸟套餐</h3>
              </div>
              <div class="package-content">
                <div class="package-top-row">
                  <div class="package-points">
                    <img src="@/assets/logo/count.png" alt="积分" class="points-icon-img" />
                    <span>100</span>
                  </div>
                  <div class="package-price">¥9.9</div>
                </div>
                <div class="package-desc">永久会员 + 100 积分（限前500名）</div>
              </div>
              <div class="package-badge" v-if="selectedPackage === 'limited'">
                <i class="el-icon-check"></i>
              </div>
            </div>

            <!-- 基础套餐 -->
            <div 
              class="package-item" 
              :class="{ 'active': selectedPackage === 'basic' }"
              role="radio" tabindex="0" :aria-checked="selectedPackage === 'basic'"
              @keydown.enter.prevent="selectPackage('basic')" @keydown.space.prevent="selectPackage('basic')"
              @click="selectPackage('basic')">
              <div class="package-header">
                <h3>基础套餐</h3>
              </div>
              <div class="package-content">
                <div class="package-top-row">
                  <div class="package-points">
                    <img src="@/assets/logo/count.png" alt="积分" class="points-icon-img" />
                    <span>100</span>
                  </div>
                  <div class="package-price">¥9.9</div>
                </div>
                <div class="package-desc">100积分，永久有效。</div>
              </div>
              <div class="package-badge" v-if="selectedPackage === 'basic'">
                <i class="el-icon-check"></i>
              </div>
            </div>

            <!-- 标准终身套餐 -->
            <div 
              class="package-item"
              :class="{ 'active': selectedPackage === 'standard' }"
              role="radio" tabindex="0" :aria-checked="selectedPackage === 'standard'"
              @keydown.enter.prevent="selectPackage('standard')" @keydown.space.prevent="selectPackage('standard')"
              @click="selectPackage('standard')">
              <div class="package-header">
                <h3>标准套餐</h3>
              </div>
              <div class="package-content">
                <div class="package-top-row">
                  <div class="package-points">
                    <img src="@/assets/logo/count.png" alt="积分" class="points-icon-img" />
                    <span>100</span>
                  </div>
                  <div class="package-price">¥19.9</div>
                </div>
                <div class="package-desc">标准终身会员 + 100 积分</div>
              </div>
              <div class="package-badge" v-if="selectedPackage === 'standard'">
                <i class="el-icon-check"></i>
              </div>
            </div>
          </div>

          <!-- 支付方式 -->
          <div class="payment-section">
            <h3 class="section-title">支付方式</h3>
            <div class="payment-methods">
              <div 
                class="payment-method-item active">
                <div class="payment-radio">
                  <i class="el-icon-check"></i>
                </div>
                <i class="el-icon-wallet"></i>
                <span>微信支付</span>
              </div>
            </div>
          </div>

          <!-- 提交按钮 -->
          <div class="submit-section">
            <el-button 
              type="primary" 
              size="large"
              :loading="processing"
              :disabled="!selectedPackage"
              @click="handleRecharge"
              class="recharge-btn">
              <i class="el-icon-wallet"></i>
              立即充值
            </el-button>
          </div>
        </el-card>

        <!-- 右侧：积分使用说明 -->
       
      </div>

      <!-- 二维码支付弹窗 -->
      <el-dialog
        title="扫码支付"
        v-model="showQRCode"
        width="400px"
        :close-on-click-modal="false"
        :close-on-press-escape="false"
        :show-close="false">
        <div class="qrcode-container">
          <div class="qrcode-wrapper">
            <!-- 如果 qrCodeUrl 是 code_url（微信支付格式），使用在线二维码生成服务 -->
            <!-- 如果 qrCodeUrl 是图片 URL，直接显示 -->
            <img 
              :src="getQRCodeImageUrl(qrCodeUrl)" 
              alt="支付二维码" 
              class="qrcode-image"
              @error="handleQRCodeError" />
          </div>
          <p class="qrcode-tip">请使用微信扫描二维码完成支付</p>
          <p class="qrcode-order">订单号：{{ currentOrderNo }}</p>
        </div>
        <template #footer>
          <div class="dialog-footer">
            <el-button @click="cancelPayment">取消支付</el-button>
          </div>
        </template>
      </el-dialog>
    
  </div>
</template>

<script>
import { mapState } from 'vuex'
import { ElMessage } from 'element-plus'

export default {
  name: 'MemberRecharge',
  data() {
    return {
      selectedPackage: 'limited', // 当前选中的套餐：默认选中限时特惠
      paymentMethod: 'wepay', // 支付方式：微信支付
      processing: false, // 是否正在处理
      userPoints: 0, // 用户当前积分
      currentOrderNo: null, // 当前订单号
      pollingInterval: null, // 订单状态轮询定时器
      showQRCode: false, // 是否显示二维码
      qrCodeUrl: '', // 二维码URL
      apiBaseUrl: process.env.VUE_APP_API_BASE_URL || ''
    }
  },
  beforeUnmount() {
    // 组件卸载前清除轮询
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
    }
  },
  computed: {
    ...mapState(['userInfo', 'isLogin'])
  },
  async mounted() {
    if (!this.isLogin) {
      ElMessage.warning('请先登录');
      this.$router.push('/');
      return;
    }
    await this.getUserPoints();
  },
  methods: {
    // 选择套餐
    selectPackage(packageType) {
      this.selectedPackage = packageType;
    },

    // 获取用户积分
    async getUserPoints() {
      try {
        const userId = localStorage.getItem('id');
        if (!userId) return;

        const response = await this.$http.get(`/user/${userId}`, {
          headers: {
            'Authorization': 'Bearer ' + (localStorage.getItem('token') || '')
          }
        });

        if (response.data && (response.data.code === 0 || response.data.code === '0' || response.data.desc === 'success')) {
          const userData = response.data.data || response.data.message || response.data;
          this.userPoints = userData.points || userData.credits || 0;
          // 更新store中的用户信息
          if (this.userInfo) {
            this.$store.commit('setUserInfo', { ...this.userInfo, points: this.userPoints });
          }
        }
      } catch (error) {
        console.error('获取用户积分失败:', error);
      }
    },

    // 处理充值
    async handleRecharge() {
      if (!this.selectedPackage) {
        ElMessage.warning('请选择套餐');
        return;
      }

      this.processing = true;

      try {
        const token = localStorage.getItem('token');

        if (!token) {
          ElMessage.error('请先登录');
          this.$router.push('/');
          return;
        }

        // 根据前端套餐选择，映射后端的 product_type / product_id
        let orderData;
        if (this.selectedPackage === 'limited') {
          // A：创世会员 9.9 元终身会员 + 100 积分（限前 500 名）
          orderData = {
            product_type: 'vip',
            product_id: 'founder'
          };
        } else if (this.selectedPackage === 'basic') {
          // B：基础包 9.9 元 100 积分（仅积分）
          orderData = {
            product_type: 'points',
            product_id: 1
          };
        } else if (this.selectedPackage === 'standard') {
          // C：标准终身 19.9 元终身会员 + 100 积分
          orderData = {
            product_type: 'vip',
            product_id: 'lifetime_standard'
          };
        } else {
          // 兜底：如果出现未知套餐类型，给出提示
          ElMessage.error('未知的套餐类型，请刷新页面重试');
          this.processing = false;
          return;
        }

        const apiUrl = this.apiBaseUrl 
          ? `${this.apiBaseUrl}/payment/create-order`
          : '/payment/create-order';

        const createResponse = await this.$http.post(apiUrl, orderData, {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + token // 包含 JWT token
          }
        });

        if (!createResponse.data || (createResponse.data.code !== 0 && createResponse.data.code !== '0')) {
          throw new Error(createResponse.data?.message || '创建订单失败');
        }

        const orderInfo = createResponse.data.message || createResponse.data.data || createResponse.data;
        
        // 微信支付 V3 返回格式：{ "code_url": "weixin://wxpay/bizpayurl/up?pr=xxx" }
        // 后端应该返回：{ order_no: "xxx", code_url: "weixin://wxpay/bizpayurl/up?pr=xxx" }
        const orderNo = orderInfo.order_no || orderInfo.order_id || orderInfo.out_trade_no;
        const codeUrl = orderInfo.code_url;

        if (!orderNo) {
          throw new Error('订单创建失败，未返回订单号');
        }

        if (!codeUrl) {
          throw new Error('订单创建失败，未返回支付二维码链接');
        }

        this.currentOrderNo = orderNo;
        ElMessage.success('订单创建成功，请扫码支付');

        // 直接使用返回的 code_url 显示二维码
        this.qrCodeUrl = codeUrl;
        this.showQRCode = true;
        this.processing = false;
        
        // 开始轮询订单状态
        this.startPollingOrderStatus(orderNo);

      } catch (error) {
        console.error('充值失败:', error);
        ElMessage.error(error.response?.data?.message || error.message || '充值失败，请稍后重试');
        this.processing = false;
      }
    },


    // 检测设备类型
    detectDevice() {
      const ua = navigator.userAgent.toLowerCase();
      if (ua.includes('micromessenger')) {
        return 'wepay'; // 微信内浏览器
      } else if (ua.includes('qq/')) {
        return 'qq'; // 手机QQ内浏览器
      } else if (/mobile|android|iphone|ipad/.test(ua)) {
        return 'mobile'; // 手机浏览器
      } else {
        return 'pc'; // 电脑浏览器
      }
    },

    // 开始轮询订单状态
    startPollingOrderStatus(orderNo) {
      // 清除之前的轮询
      if (this.pollingInterval) {
        clearInterval(this.pollingInterval);
      }

      let pollCount = 0;
      const maxPolls = 100; // 最多轮询100次（5分钟）

      this.pollingInterval = setInterval(async () => {
        pollCount++;
        
        if (pollCount > maxPolls) {
          clearInterval(this.pollingInterval);
          this.pollingInterval = null;
          return;
        }

        try {
          const token = localStorage.getItem('token');
          const apiUrl = this.apiBaseUrl 
            ? `${this.apiBaseUrl}/payment/order/${orderNo}?sync=true`
            : `/payment/order/${orderNo}?sync=true`;

          const response = await this.$http.get(apiUrl, {
            headers: {
              'Authorization': 'Bearer ' + token
            }
          });

          // 后端在 sync=true 时会主动去微信查询订单状态
          // 约定：response.data.message.success === true 表示支付成功
          if (response.data) {
            const msg = response.data.message || response.data.data || response.data;
            const success = msg && msg.success === true;
            const tradeState = msg && (msg.trade_state || msg.tradeState || msg.status_text);

            if (success) {
              // 支付成功
              clearInterval(this.pollingInterval);
              this.pollingInterval = null;
              this.showQRCode = false;
              this.processing = false;
              
              // 更新用户积分
              await this.getUserPoints();
              
              ElMessage.success('支付成功！积分已到账');
              
              // 跳转到成功页面或刷新
              setTimeout(() => {
                this.$router.push('/member/recharge/success');
              }, 1500);
              return;
            }

            // 未成功，根据 trade_state 做不同提示（只提示一次，不打断轮询）
            if (tradeState) {
              // 常见取值：NOTPAY, CLOSED, PAYERROR 等
              // 这里只记录日志，不每次都弹窗打扰用户
              console.log('当前订单支付状态：', tradeState);
            }
          }
        } catch (error) {
          console.error('查询订单状态失败:', error);
          // 查询失败不中断轮询，继续尝试
        }
      }, 3000); // 每3秒查询一次
    },

    // 获取二维码图片 URL
    // 如果传入的是 code_url（微信支付格式），使用在线二维码生成服务转换为图片
    // 如果传入的是图片 URL，直接返回
    getQRCodeImageUrl(codeUrl) {
      if (!codeUrl) {
        return '';
      }
      
      // 判断是否是微信支付的 code_url 格式
      // code_url 格式：weixin://wxpay/bizpayurl/up?pr=xxx
      if (codeUrl.startsWith('weixin://')) {
        // 使用在线二维码生成服务将 code_url 转换为二维码图片
        // 使用 qrcode.js.org 的在线 API（免费、无需后端）
        const encodedUrl = encodeURIComponent(codeUrl);
        return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodedUrl}`;
      }
      
      // 如果已经是图片 URL，直接返回
      return codeUrl;
    },

    // 处理二维码图片加载错误
    handleQRCodeError(event) {
      console.error('二维码图片加载失败:', event);
      ElMessage.error('二维码加载失败，请刷新页面重试');
    },

    // 取消支付
    cancelPayment() {
      if (this.pollingInterval) {
        clearInterval(this.pollingInterval);
        this.pollingInterval = null;
      }
      this.showQRCode = false;
      this.processing = false;
      this.currentOrderNo = null;
      this.qrCodeUrl = '';
    }
  }
}
</script>

<style scoped>
.member-recharge-container {
  min-height: calc(100vh - 90px);
  padding: 40px 20px;

}

.header {
  text-align: center;
  margin-bottom: 40px;
  color: #fff;
}

.page-title {
  font-size: 36px;
  font-weight: 600;
  margin-bottom: 10px;
  color: #fff;
}

.page-description {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.9);
}

.content-wrapper {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-height: calc(100vh - 200px); /* 确保有足够高度用于垂直居中 */
  justify-content: center; /* 垂直居中 */
  align-items: center; /* 水平居中 */
}

.main-content {
  display: flex;
  gap: 20px;
  align-items: stretch; /* 使子元素高度相同 */
  width: 60%;
  margin: 0 auto; /* 水平居中 */
}

.main-content .left-section {
  flex: 1; /* 宽度比为 1 */
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.main-content .recharge-card {
  flex: 3; /* 宽度比为 3 */
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.points-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
}

.points-card  :deep(.el-card__body) {
  padding: 30px;
}

.points-info {
  display: flex;
  align-items: center;
  gap: 30px;
  color: #fff;
}

.points-icon {
  font-size: 64px;
  opacity: 0.9;
}

.points-icon-img {
  width: 24px;
  height: 24px;
  vertical-align: middle;
  margin-left: 4px;
}

.points-icon-small {
  width: 16px;
  height: 16px;
  vertical-align: middle;
  margin: 0 2px;
  display: inline-block;
}

.points-details h3 {
  font-size: 18px;
  margin-bottom: 10px;
  opacity: 0.9;
}

.points-value {
  font-size: 48px;
  font-weight: 600;
  margin: 10px 0;
}

.points-tip {
  font-size: 14px;
  opacity: 0.8;
}

.points-history-link {
  display: inline-block;
  margin-top: 10px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.95);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.points-history-link:hover {
  color: #fff;
}

.recharge-card {
  background: #fff;
}

.card-header {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.recharge-packages {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
}

.package-item {
  width: 100%;
  padding: 14px 18px;
  border: 2px solid #e4e7ed;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  background: #fff;
}

.package-item:hover {
  border-color: #07c160;
  box-shadow: 0 4px 12px rgba(7, 193, 96, 0.2);
}

.package-item.active {
  border-color: #07c160;
  background: #e8f8f0;
  box-shadow: 0 4px 12px rgba(7, 193, 96, 0.3);
}

/* 限时特惠套餐样式 */
.limited-package {
  border-color: #f56c6c;
  background: #fff7f7;
}

.limited-package:hover {
  border-color: #f56c6c;
  box-shadow: 0 4px 12px rgba(245, 108, 108, 0.2);
}

.limited-package.active {
  border-color: #f56c6c;
  background: #ffecec;
  box-shadow: 0 4px 12px rgba(245, 108, 108, 0.3);
}

.package-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.package-header h3 {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.package-price {
  font-size: 20px;
  font-weight: 600;
  color: #07c160;
}

.package-content {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.package-points {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.package-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.package-points img {
  width: 20px;
  height: 20px;
  vertical-align: middle;
}

.package-desc {
  font-size: 13px;
  color: #909399;
}

.package-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 20px;
  height: 20px;
  font-size: 12px;
  background: #07c160;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

/* 左上角“限时特惠”角标 */
.limited-badge {
  position: absolute;
  top: 0;
  left: 0;
  padding: 3px 8px;
  background: linear-gradient(135deg, #ff7f50, #f56c6c);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  border-radius: 6px 0 6px 0;
}

.payment-section {
  margin: 30px 0;
  padding-top: 30px;
  border-top: 1px solid #e4e7ed;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
}

.payment-methods {
  display: flex;
  gap: 20px;
  justify-content: center; /* 水平居中 */
}

.payment-method-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border: 2px solid #e4e7ed;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 16px;
  background: #fff;
}

.payment-method-item:hover {
  border-color: #07c160;
  background: #f5f7fa;
}

.payment-method-item.active {
  border-color: #07c160;
  background: #e8f8f0;
}

.payment-radio {
  width: 18px;
  height: 18px;
  border: 2px solid #dcdfe6;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.3s;
}

.payment-method-item.active .payment-radio {
  border-color: #07c160;
  background: #07c160;
}

.payment-method-item.active .payment-radio i {
  color: #fff;
  font-size: 12px;
}

.payment-method-item i.el-icon-wallet {
  color: #606266;
  font-size: 18px;
}

.payment-logo {
  width: 18px;
  height: 18px;
  object-fit: contain;
  flex-shrink: 0;
}

/* 二维码支付弹窗 */
.qrcode-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
}

.qrcode-wrapper {
  width: 300px;
  height: 300px;
  padding: 20px;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
}

.qrcode-image {
  max-width: 100%;
  max-height: 100%;
  display: block;
}

.qrcode-tip {
  font-size: 16px;
  color: #303133;
  margin: 10px 0;
  text-align: center;
}

.qrcode-order {
  font-size: 12px;
  color: #909399;
  margin-top: 10px;
  text-align: center;
}

.submit-section {
  margin-top: 30px;
  text-align: center;
}

.recharge-btn {
  width: 100%;
  max-width: 400px;
  height: 50px;
  font-size: 18px;
}

.info-card {
  background: #fff;
}

.info-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.info-list li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  font-size: 14px;
  color: #606266;
  border-bottom: 1px solid #f0f0f0;
}

.info-list li:last-child {
  border-bottom: none;
}

.info-list li i {
  color: #07c160;
  font-size: 16px;
}

.info-list li span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  /* 平板：放宽内容宽度，避免 60% 过窄 */
  .main-content {
    width: 92%;
  }
}

@media (max-width: 768px) {
  .member-recharge-container {
    padding: 16px 12px;
    background: var(--kid-bg, #f5f6fb);
  }

  .page-title {
    font-size: 28px;
  }

  .points-info {
    flex-direction: column;
    text-align: center;
  }

  /* 手机：内容铺满（原 60% 宽度会导致内容过窄） */
  .main-content {
    flex-direction: column;
    width: 100%;
  }

  .main-content .left-section,
  .main-content .recharge-card,
  .main-content .info-card {
    flex: none;
    width: 100%;
  }

  .recharge-packages {
    flex-direction: column;
  }

  .package-item {
    min-width: 100%;
  }

  /* 卡片圆角统一 */
  .points-card,
  .recharge-card,
  .info-card {
    border-radius: var(--kid-radius, 16px);
  }
}

.member-recharge-container { background:#fffcf5; }
.content-wrapper { min-height:0; align-items:stretch; justify-content:flex-start; }
.main-content { width:100%; max-width:1050px; align-items:flex-start; }
.main-content .left-section { flex:1 1 260px; } .main-content .recharge-card { flex:2 1 580px; }
.points-card { background:#7340c6; border:2px solid #30231e; border-radius:16px; box-shadow:4px 4px 0 #f8df72; }
.info-card, .recharge-card { border:2px solid #30231e; border-radius:16px; background:#fff; }
.package-item { border-radius:12px; } .package-item.active { border-color:#7838e8; box-shadow:0 0 0 2px #e3d4ff; }
.package-item:focus-visible, .points-history-link:focus-visible { outline:3px solid #7943db; outline-offset:3px; }
@media(max-width:768px) { .member-recharge-container { padding:20px 14px 48px; } .main-content { flex-direction:column; } .main-content .left-section, .main-content .recharge-card { width:100%; flex:auto; } }
</style>

