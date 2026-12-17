<template>
  <main class="scenes">
    <header>
      <div>
        <small>动画 / 场景库</small>
        <h1>我的场景</h1>
      </div>
      <StoryboardSources
        library
        :disabled="saving"
        :remaining="24"
        @local="picker.click()"
        @insert="importFiles"
      />
      <input
        hidden
        ref="picker"
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp"
        @change="pick"
      />
    </header>
    <div class="filters">
      <label
        ><span>搜索</span
        ><input type="search" v-model="q" maxlength="64" placeholder="输入场景名称或标签"
      /></label>
      <span>保存后可在「分镜动画 → 角色 + 场景」中反复使用</span>
    </div>
    <p v-if="notice" role="status">{{ notice }}</p>
    <p v-if="error" role="alert">{{ error }} <button @click="load()">重试加载</button></p>
    <div v-if="!rows.length && !loading && !error" class="empty">
      <svg
        viewBox="0 0 140 100"
        width="140"
        fill="none"
        stroke="#34243b"
        stroke-width="3"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <rect x="21" y="18" width="103" height="72" rx="9" fill="#ffcc78" transform="rotate(6 72 54)" />
        <rect x="12" y="9" width="104" height="74" rx="9" fill="#e5d9ff" />
        <circle cx="86" cy="30" r="10" fill="#fff2b0" />
        <path d="M13 63 42 29l26 29 16-13 31 22v8q0 8-8 8H21q-8 0-8-8Z" fill="#95d7bc" />
      </svg>
      <h2>{{ q ? '没有匹配的场景' : '保存第一张场景图' }}</h2>
      <p>
        {{
          q
            ? '试试别的名称，或清除搜索条件。'
            : '从我的插画、场景素材或背景素材中选择，也可以上传本地图片。'
        }}
      </p>
      <button class="main" v-if="q" @click="q = ''">查看全部</button>
      <button class="main" v-else :disabled="saving" @click="picker.click()">＋ 上传场景</button>
    </div>
    <div class="gallery">
      <article v-for="item in rows" :key="item._id">
        <button class="cover" @click="preview(item)" :aria-label="'预览 ' + item.name">
          <img :src="item.thumbnail" :alt="item.name" loading="lazy" /><span
            >{{ item.width }} × {{ item.height }}</span
          >
        </button>
        <div class="body">
          <h2>{{ item.name }}</h2>
          <div class="tags">
            <button v-for="tag in item.tags" :key="tag" @click="q = tag"># {{ tag }}</button>
          </div>
          <div class="buttons">
            <button class="main" :disabled="saving" @click="useFrame(item)">用作首帧</button
            ><button @click="edit(item)" :disabled="saving">编辑</button
            ><button @click="remove(item)" :disabled="saving">删除</button>
          </div>
        </div>
      </article>
    </div>
    <p v-if="loading" role="status">正在加载场景…</p>
    <button v-else-if="more" class="more" @click="load(true)">加载更多</button>
    <dialog ref="editor" aria-label="编辑场景">
      <form @submit.prevent="save">
        <h2>编辑场景</h2>
        <label>场景名称<input required maxlength="64" v-model.trim="name" /></label>
        <label>标签<input v-model="tags" placeholder="用逗号隔开，例如 森林，冬天，夜晚" /></label>
        <small>最多 10 个标签，每个不超过 24 字</small>
        <p role="alert" v-if="editError">{{ editError }}</p>
        <div class="buttons">
          <button type="button" @click="editor.close()">取消</button
          ><button class="main" :disabled="saving || !name">保存</button>
        </div>
      </form>
    </dialog>
    <dialog ref="viewer" class="viewer" @close="clearPreview">
      <div class="buttons">
        <h2>{{ previewName }}</h2>
        <button @click="viewer.close()">关闭</button>
      </div>
      <img v-if="url" :src="url" :alt="previewName" />
      <p v-else>加载中…</p>
    </dialog>
  </main>
</template>
<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import StoryboardSources from '@/components/StoryboardSources.vue';
import { listScenes, sceneFile, saveScene, updateScene, removeScene } from '@/utils/sceneAssets';
import { setVideoFrame } from '@/utils/videoFrame';
const router = useRouter();
const picker = ref(null),
  editor = ref(null),
  viewer = ref(null),
  rows = ref([]),
  q = ref(''),
  name = ref(''),
  tags = ref(''),
  url = ref(''),
  previewName = ref('');
const loading = ref(false),
  more = ref(false),
  saving = ref(false),
  notice = ref(''),
  error = ref(''),
  editError = ref('');
let page = 0,
  revision = 0,
  edited,
  timer,
  previewRevision = 0;
async function load(append = false) {
  clearTimeout(timer);
  const rev = ++revision,
    next = append ? page + 1 : 1;
  loading.value = true;
  error.value = '';
  try {
    const data = await listScenes(next, q.value.trim());
    if (rev !== revision) return;
    rows.value = append ? [...rows.value, ...data.items] : data.items;
    page = next;
    more.value = data.more;
  } catch (e) {
    if (rev === revision) error.value = e.message;
  } finally {
    if (rev === revision) loading.value = false;
  }
}
watch(q, () => {
  clearTimeout(timer);
  revision++;
  loading.value = true;
  timer = setTimeout(() => load(), 260);
});
function pick(e) {
  importFiles([...e.target.files]);
  e.target.value = '';
}
async function importFiles(files) {
  if (!files.length || saving.value) return;
  if (files.length > 24) {
    error.value = '每次最多导入 24 张图片';
    return;
  }
  saving.value = true;
  let saved = 0,
    duplicate = 0;
  const failed = [];
  try {
    for (const [i, file] of files.entries()) {
      notice.value = '正在保存 ' + (i + 1) + ' / ' + files.length;
      try {
        const title =
          file.name
            .replace(/\.(webp|jpe?g|png)$/i, '')
            .trim()
            .slice(0, 64) || '未命名场景';
        const data = await saveScene(file, title);
        if (data.duplicate) duplicate++;
        else saved++;
      } catch (e) {
        failed.push(file.name + '：' + e.message);
      }
    }
    notice.value =
      '已保存 ' +
      saved +
      ' 张' +
      (duplicate ? '，跳过重复图片 ' + duplicate + ' 张' : '') +
      (failed.length ? '。未保存：' + failed.join('；') : '');
    q.value = '';
    await load();
  } finally {
    saving.value = false;
  }
}
function edit(item) {
  edited = item;
  name.value = item.name;
  tags.value = item.tags.join('，');
  editError.value = '';
  editor.value.showModal();
}
async function save() {
  const values = [
    ...new Set(
      tags.value
        .split(/[,，、]/)
        .map((s) => s.trim())
        .filter(Boolean)
    ),
  ];
  if (values.length > 10 || values.some((t) => t.length > 24)) {
    editError.value = '标签过长或数量过多';
    return;
  }
  saving.value = true;
  try {
    await updateScene(edited._id, name.value, values);
    editor.value.close();
    notice.value = '已更新场景';
    await load();
  } catch (e) {
    editError.value = e.message;
  } finally {
    saving.value = false;
  }
}
async function remove(item) {
  if (!window.confirm('确定从我的场景删除「' + item.name + '」？不会删除原插画或已生成的视频。')) return;
  saving.value = true;
  try {
    await removeScene(item._id);
    notice.value = '已删除场景';
    await load();
  } catch (e) {
    error.value = e.message;
  } finally {
    saving.value = false;
  }
}
async function useFrame(item) {
  saving.value = true;
  try {
    setVideoFrame(await sceneFile(item));
    await router.push({ name: 'StoryVideo' });
  } catch (e) {
    error.value = e.message;
  } finally {
    saving.value = false;
  }
}
function clearPreview() {
  previewRevision++;
  if (url.value) URL.revokeObjectURL(url.value);
  url.value = '';
}
async function preview(item) {
  const id = ++previewRevision;
  previewName.value = item.name;
  viewer.value.showModal();
  try {
    const file = await sceneFile(item);
    if (id === previewRevision) url.value = URL.createObjectURL(file);
  } catch (e) {
    if (id === previewRevision) {
      viewer.value.close();
      error.value = e.message;
    }
  }
}
onMounted(() => load());
onBeforeUnmount(() => {
  clearTimeout(timer);
  revision++;
  clearPreview();
});
</script>
<style scoped>
.scenes {
  padding: clamp(18px, 3vw, 44px);
  color: var(--ks-ink, #322534);
  min-width: 0;
}
header,
.filters,
.buttons,
.tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}
header,
.filters,
.viewer .buttons {
  justify-content: space-between;
}
h1 {
  font-size: 30px;
  margin: 4px 0;
}
h2 {
  font-size: 17px;
  margin: 0;
  overflow-wrap: anywhere;
}
small,
.filters span,
p {
  color: #6c6076;
  font-size: 14px;
  line-height: 1.65;
}
header small {
  color: #7137e5;
  font-weight: 700;
}
.filters {
  margin: 22px 0;
}
.filters label {
  display: flex;
  align-items: center;
  gap: 12px;
}
button,
input {
  font: inherit;
  font-size: 14px;
  border-radius: 10px;
  padding: 10px 13px;
  background: white;
  border: 1px solid #d9d2df;
  color: inherit;
}
button {
  cursor: pointer;
}
button:hover {
  border-color: #7637ed;
}
button:disabled {
  opacity: 0.55;
  cursor: default;
}
button.main {
  background: #7337ea;
  border-color: #7337ea;
  color: white;
}
.empty {
  text-align: center;
  padding: 65px 18px;
  background: #fffdf8;
  border: 2px dashed #d9cde7;
  border-radius: 20px;
}
.empty h2 {
  font-size: 21px;
  margin-top: 12px;
}
.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr));
  gap: 22px;
}
article,
dialog {
  border: 2px solid #302235;
  border-radius: 18px;
  box-shadow: 3px 4px #302235;
  background: white;
  overflow: hidden;
}
.cover {
  display: block;
  width: 100%;
  padding: 0;
  position: relative;
  background: #f5f0e9;
  border: 0;
  border-radius: 0;
  aspect-ratio: 4/3;
}
.cover img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}
.cover span {
  position: absolute;
  right: 9px;
  bottom: 8px;
  padding: 4px 7px;
  background: #281d37ba;
  color: white;
  border-radius: 6px;
  font-size: 12px;
}
.body {
  padding: 16px;
}
.tags {
  margin: 10px 0;
}
.tags button {
  background: #f3eeff;
  border: none;
  padding: 4px 7px;
  color: #6339b0;
  overflow-wrap: anywhere;
}
.body .main {
  flex: 1;
}
.more {
  display: block;
  margin: 24px auto;
}
dialog {
  padding: 24px;
  width: min(410px, 88vw);
  box-sizing: border-box;
  overflow: auto;
  color: inherit;
}
dialog::backdrop {
  background: #22172b88;
}
form label {
  display: block;
  margin: 18px 0 4px;
}
form input {
  width: 100%;
  box-sizing: border-box;
  margin-top: 6px;
}
form .buttons {
  justify-content: flex-end;
  margin-top: 22px;
}
.viewer {
  width: min(960px, 94vw);
}
.viewer img {
  display: block;
  max-width: 100%;
  max-height: 72vh;
  margin: 16px auto 0;
}
[role='alert'] {
  color: #993319;
}
</style>
