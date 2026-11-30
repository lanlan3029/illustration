<template>
  <div class="points-history-page">
    <header class="ph-header">
      <div>
        <h1>{{ $t('pointsHistory.title') }}</h1>
        <p class="ph-balance">
          {{ $t('pointsHistory.currentBalance') }}
          <strong>{{ userPoints }}</strong>
          <img src="@/assets/logo/count.png" alt="" class="ph-coin" />
        </p>
      </div>
      <div class="ph-header-links">
        <router-link to="/member/generation-history" class="ph-recharge-link ph-recharge-link--secondary">
          <span>{{ $t('generationHistory.viewHistory') }}</span><span class="ph-link-arrow" aria-hidden="true">→</span>
        </router-link>
        <router-link to="/member/recharge" class="ph-recharge-link ph-recharge-link--primary">
          <span>{{ $t('pointsHistory.goRecharge') }}</span><span class="ph-link-arrow" aria-hidden="true">→</span>
        </router-link>
      </div>
    </header>

    <div v-if="$route.query.bookId" class="book-history-filter">
      {{ $i18n.locale === 'en' ? 'Showing rewards for this book' : '正在查看此绘本的积分奖励记录' }}
      <router-link to="/member/points-history">{{ $i18n.locale === 'en' ? 'View all points' : '查看全部积分' }}</router-link>
    </div>
    <div v-if="!$route.query.bookId" class="ph-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="ph-tab"
        :class="{ active: activeKind === tab.key }"
        :aria-pressed="activeKind === tab.key"
        @click="switchKind(tab.key)"
      >
        {{ $t(tab.label) }}
      </button>
    </div>

    <div v-loading="loading" class="ph-list-wrap">
      <ul v-if="list.length" class="ph-list">
        <li v-for="item in list" :key="item.id" class="ph-item">
          <div class="ph-item-main">
            <span class="ph-item-title">{{ item.title || fallbackTitle(item) }}</span>
            <span class="ph-item-time">{{ formatTime(item.created_at) }}</span>
          </div>
          <span
            class="ph-item-delta"
            :class="item.delta >= 0 ? 'is-earn' : 'is-consume'"
          >
            {{ item.delta >= 0 ? '+' : '' }}{{ item.delta }}
          </span>
        </li>
      </ul>
      <el-empty v-else-if="!loading" :description="$t('pointsHistory.empty')" />

      <div v-if="total > pageSize" class="ph-pagination">
        <el-pagination
          background
          layout="prev, pager, next"
          :current-page="page"
          :page-size="pageSize"
          :total="total"
          @current-change="onPageChange"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { mapState } from 'vuex';
import { fetchPointsHistory } from '@/utils/pointsHistoryApi';

export default {
  name: 'PointsHistory',
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      page: 1,
      pageSize: 20,
      activeKind: 'all',
      tabs: [
        { key: 'all', label: 'pointsHistory.tabAll' },
        { key: 'earn', label: 'pointsHistory.tabEarn' },
        { key: 'consume', label: 'pointsHistory.tabConsume' },
      ],
    };
  },
  computed: {
    ...mapState(['userInfo']),
    userPoints() {
      return (this.userInfo && (this.userInfo.points ?? this.userInfo.credits)) || 0;
    },
  },
  watch: { '$route.query.bookId'() { this.page = 1; this.activeKind = 'all'; this.loadHistory(); } },
  mounted() {
    this.loadHistory();
  },
  methods: {
    fallbackTitle(item) {
      const map = {
        consume_image: this.$t('pointsHistory.typeConsumeImage'),
        consume_image_edit: this.$t('pointsHistory.typeConsumeEdit'),
        earn_purchase: this.$t('pointsHistory.typeEarnPurchase'),
        earn_book_approval: this.$t('pointsHistory.typeEarnBook'),
        earn_welcome: this.$t('pointsHistory.typeEarnWelcome'),
        refund: this.$t('pointsHistory.typeRefund'),
      };
      return map[item.type] || this.$t('pointsHistory.typeOther');
    },
    formatTime(iso) {
      if (!iso) return '';
      try {
        const d = new Date(iso);
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
      } catch {
        return iso;
      }
    },
    async loadHistory() {
      this.loading = true;
      try {
        const data = await fetchPointsHistory(this.$http, {
          page: this.page,
          pageSize: this.pageSize,
          kind: this.activeKind,
          bookId: this.$route.query.bookId || '',
        });
        this.list = data.list || [];
        this.total = data.total || 0;
      } catch (e) {
        this.$message?.error?.(e?.message || this.$t('pointsHistory.loadFailed'));
      } finally {
        this.loading = false;
      }
    },
    switchKind(kind) {
      if (this.activeKind === kind) return;
      this.activeKind = kind;
      this.page = 1;
      this.loadHistory();
    },
    onPageChange(p) {
      this.page = p;
      this.loadHistory();
    },
  },
};
</script>

<style scoped>
.book-history-filter { margin: 16px 0; padding: 12px 16px; border-radius: 10px; background: #fff7e7; color: #946c39; font-size: 14px; }
.book-history-filter a { display: inline-block; margin-left: 16px; color: #765a9e; }
.points-history-page {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px 16px calc(32px + var(--kid-tabbar-h, 0px));
}

.ph-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.ph-header h1 {
  margin: 0 0 8px;
  font-size: 1.5rem;
  color: #2c3e50;
}

.ph-balance {
  margin: 0;
  font-size: 14px;
  color: #606266;
  display: flex;
  align-items: center;
  gap: 4px;
}

.ph-balance strong {
  font-size: 20px;
  color: #6c5ce7;
}

.ph-coin {
  width: 18px;
  height: 18px;
}

.ph-header-links {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  flex-shrink: 0;
}

.ph-recharge-link {
  font-size: 14px;
  color: #6c5ce7;
  text-decoration: none;
}

.ph-recharge-link:hover {
  text-decoration: underline;
}

.ph-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.ph-tab {
  flex: 1;
  border: 1px solid #e4e7ed;
  background: #fff;
  border-radius: 999px;
  padding: 8px 12px;
  font-size: 14px;
  color: #606266;
  cursor: pointer;
}

.ph-tab.active {
  background: #6c5ce7;
  border-color: #6c5ce7;
  color: #fff;
  font-weight: 600;
}

.ph-list-wrap {
  min-height: 200px;
}

.ph-list {
  list-style: none;
  margin: 0;
  padding: 0;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  overflow: hidden;
}

.ph-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid #f0f0f5;
}

.ph-item:last-child {
  border-bottom: none;
}

.ph-item-main {
  min-width: 0;
  flex: 1;
}

.ph-item-title {
  display: block;
  font-size: 15px;
  color: #303133;
  font-weight: 500;
  line-height: 1.4;
}

.ph-item-time {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
}

.ph-item-delta {
  flex-shrink: 0;
  font-size: 18px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.ph-item-delta.is-earn {
  color: #67c23a;
}

.ph-item-delta.is-consume {
  color: #f56c6c;
}

.ph-pagination {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

@media (max-width: 768px) {
  .points-history-page {
    padding-top: 16px;
  }

  .ph-header {
    flex-direction: column;
  }
}

.points-history-page { max-width:900px; padding:36px 20px 64px; }
.ph-header { padding:24px; border:2px solid #30231e; border-radius:18px; background:#fff9ed; box-shadow:4px 4px 0 #ffe47a; align-items:center; }
.ph-header h1 { color:#30231e; font-size:30px; }
.ph-balance { color:#5e5258; } .ph-balance strong { color:#7134cf; font-size:26px; }
.ph-tab { min-height:44px; border:1.5px solid #d7cbd9; color:#413640; }
.ph-tab.active { background:#7838e8; border-color:#7838e8; }
.ph-list { border:1px solid #e7dce8; box-shadow:none; overflow:hidden; }
.ph-item-title { color:#302b32; } .ph-item-time { color:#6e6570; }
.ph-tab:focus-visible, a:focus-visible { outline:3px solid #7943db; outline-offset:3px; }
@media(max-width:600px) { .points-history-page { padding:20px 14px 48px; } .ph-header { flex-wrap:wrap; padding:18px; } .ph-header-links { align-items:flex-start; } }

.ph-header-links { flex-direction:row; align-items:center; gap:10px; }
.ph-recharge-link { display:inline-flex; align-items:center; justify-content:center; gap:10px; min-height:44px; padding:0 16px; box-sizing:border-box; border:2px solid #30231e; border-radius:12px; color:#30231e; background:#fff; font-size:14px; font-weight:600; line-height:1.4; transition:transform .16s ease, box-shadow .16s ease, background-color .16s ease; }
.ph-recharge-link--primary { background:#7838e8; color:#fff; box-shadow:3px 3px 0 #30231e; }
.ph-recharge-link:hover { text-decoration:none; transform:translateY(-2px); box-shadow:3px 3px 0 #30231e; }
.ph-recharge-link--secondary:hover { background:#f2e9ff; }
.ph-link-arrow { font-size:18px; line-height:1; }
@media(max-width:600px) { .ph-header-links { width:100%; align-items:stretch; } .ph-recharge-link { flex:1; padding-inline:10px; } }
@media(max-width:360px) { .ph-header-links { flex-direction:column; } }
@media(prefers-reduced-motion:reduce) { .ph-recharge-link { transition:none; } }
</style>
