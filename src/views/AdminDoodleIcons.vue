<template>
  <div class="admin-page">
    <aside class="sidebar">
      <div class="brand">KidStory <span>管理后台</span></div>
      <router-link to="/admin/books">绘本审核</router-link>
      <router-link to="/admin/rewards">积分奖励</router-link>
      <router-link to="/admin/feedback">意见建议</router-link>
      <router-link to="/admin/users">用户分析</router-link>
      <router-link class="active" to="/admin/doodle-icons">手账图标</router-link>
      <router-link to="/creation-studio/book/mine">返回我的绘本 ↗</router-link>
    </aside>
    <main>
      <header><div><p class="eyebrow">素材管理 / 手账图标</p><h1>手账图标库</h1><p>查看服务器上的图标，删除不适合的素材。</p></div><el-button :loading="loading" @click="load">刷新</el-button></header>
      <div class="toolbar"><input v-model.trim="query" aria-label="搜索图标" placeholder="搜索名称、关键词或编号"><span>{{ filtered.length }} / {{ icons.length }} 个图标</span></div>
      <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon />
      <p v-if="loading && !icons.length" role="status">正在加载图标…</p>
      <p v-else-if="!filtered.length" class="empty">没有找到符合条件的图标。</p>
      <div class="grid"><article v-for="icon in filtered" :key="icon.key">
        <div class="preview"><img :src="imageUrl(icon)" :alt="icon.name" loading="lazy" @error="imageError"></div>
        <div class="details"><strong :title="icon.name">{{ icon.name }}</strong><small :title="icon.key">{{ icon.key }}</small></div>
        <el-button size="small" type="danger" plain :loading="busy === icon.key" @click="remove(icon)">删除</el-button>
      </article></div>
    </main>
  </div>
</template>
<script>
import { ElMessageBox } from 'element-plus'
export default {
  name: 'AdminDoodleIcons',
  data() { return { icons: [], query: '', loading: false, busy: '', error: '' } },
  computed: { filtered() { const q = this.query.toLowerCase(); return this.icons.filter(i => !q || [i.name, i.key, ...(i.keywords || [])].some(s => String(s).toLowerCase().includes(q))) } },
  mounted() { this.load() },
  methods: {
    headers() { return { Authorization: `Bearer ${localStorage.getItem('token') || ''}` } },
    imageUrl(i) { return `https://api.kidstory.cc${i.pngPath}` },
    imageError(e) { e.target.style.visibility = 'hidden' },
    async load() { this.loading = true; this.error = ''; try { const { data } = await this.$http.get('/admin/doodle-icons', { headers: this.headers() }); if (data.code !== 0 || !Array.isArray(data.message)) throw new Error(); this.icons = data.message } catch (_) { this.error = '图标加载失败，请检查管理员登录状态或稍后重试。' } finally { this.loading = false } },
    async remove(icon) { if (this.busy) return; try { await ElMessageBox.confirm(`将从服务器删除“${icon.name}”的记录和素材文件，此操作无法在页面恢复。`, '确认删除图标', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }) } catch (_) { return } this.busy = icon.key; this.error = ''; try { const { data } = await this.$http.delete(`/admin/doodle-icons/${encodeURIComponent(icon.key)}`, { headers: this.headers() }); if (data.code !== 0) throw new Error(); this.icons = this.icons.filter(item => item.key !== icon.key) } catch (_) { this.error = '删除失败，请检查管理员登录状态后重试。' } finally { this.busy = '' } },
  },
}
</script>
<style scoped>
.admin-page{display:flex;min-height:calc(100vh - 100px);background:#f6f7fb;color:#303441}.sidebar{width:220px;flex-shrink:0;box-sizing:content-box;background:#fff;padding:30px 20px;border-right:1px solid #e8e9ef}.brand{font-size:21px;font-weight:750;color:#765a9e;margin-bottom:32px}.brand span{display:block;font-size:13px;color:#8b8e99;margin-top:6px}.sidebar a{display:block;padding:12px 16px;margin-bottom:8px;color:#626774;text-decoration:none;border-radius:9px}.sidebar a.active{color:#765a9e;background:#f1eafa;font-weight:600}main{flex:1;min-width:0;max-width:1500px;padding:36px}header{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-bottom:26px}h1{margin:6px 0 10px;font-size:28px}header p{margin:0;color:#737885;font-size:14px}.eyebrow{color:#8d79a6;font-size:12px}.toolbar{display:flex;gap:12px;align-items:center;margin-bottom:20px}.toolbar input,.toolbar select{box-sizing:border-box;height:42px;border:1px solid #dedfe6;border-radius:8px;background:#fff;padding:0 12px;font-size:14px;color:#303441}.toolbar input{width:280px}.toolbar span{margin-left:auto;color:#737885;font-size:14px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px}.grid article{background:white;border:1px solid #e9eaf0;border-radius:12px;padding:14px;min-width:0}.preview{height:110px;background:#f8f7f3;border-radius:8px;display:flex;align-items:center;justify-content:center}.preview img{width:75px;height:75px;object-fit:contain}.disabled .preview img{opacity:.35}.details{margin:12px 0}.details strong,.details small,.details span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.details small{color:#858996;margin:4px 0}.details span{font-size:12px;color:#6a806c}.disabled .details span{color:#9a7777}.empty{padding:30px;color:#737885}@media(max-width:768px){.admin-page{flex-direction:column}.sidebar{width:auto;padding:16px;display:flex;flex-wrap:wrap;gap:8px}.brand{width:100%;margin:0}.brand span{display:inline;margin-left:10px}.sidebar a{padding:8px;margin:0}main{padding:20px 14px}.toolbar{flex-wrap:wrap}.toolbar input{flex:1;min-width:160px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>
