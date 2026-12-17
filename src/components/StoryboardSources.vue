<template>
  <div class="sources">
    <button :disabled="disabled" @click="open(false)">{{ library ? '从图库导入' : '我的插画' }}</button>
    <button v-if="!library" :disabled="disabled" @click="open(true)">角色 + 场景</button>
    <button :disabled="disabled" @click="$emit('local')">上传本地图片</button>
    <dialog ref="modal" @cancel="close" aria-labelledby="source-heading">
      <div class="bar">
        <h2 id="source-heading">
          {{ library ? '保存到我的场景' : pair ? '选择角色与场景' : '从我的插画添加' }}
        </h2>
        <button aria-label="关闭" @click="close">×</button>
      </div>
      <div v-if="pair" class="slots">
        <button
          v-for="(label, i) in ['角色', '场景']"
          :key="label"
          :class="{ chosen: slot === i }"
          @click="switchSlot(i)"
        >
          <img v-if="refs[i]" :src="refs[i].url" alt="" /><span
            >{{ i + 1 }} · {{ label }}<br />{{ refs[i]?.name || '点击选择' }}</span
          >
        </button>
      </div>
      <div class="bar tabs">
        <button v-for="t in tabs" :key="t" :class="{ chosen: source === t }" @click="selectSource(t)">
          {{ names[t] }}
        </button>
        <button v-if="pair" @click="fileInput.click()">本地上传</button>
        <input
          type="file"
          accept="image/png,image/webp,image/jpeg"
          ref="fileInput"
          hidden
          @change="local"
        />
      </div>
      <p v-if="message" role="status">{{ message }}</p>
      <div class="grid">
        <button
          v-for="item in items"
          :key="item._id || item.url"
          :class="{ chosen: order(item) }"
          @click="choose(item)"
        >
          <img loading="lazy" :src="item.url" alt="" /><span>{{ item.name }}</span
          ><b v-if="order(item)">{{ order(item) }}</b>
        </button>
      </div>
      <p v-if="loading">正在读取…</p>
      <p v-else-if="!items.length && !message">这里还没有图片，可切换来源或上传图片。</p>
      <button v-if="more && !loading" @click="load">加载更多</button>
      <footer>
        <span>{{
          pair ? '两张图将分别用作角色与环境参考' : '按选择顺序添加 · 已选 ' + selected.length + ' 张'
        }}</span>
        <button
          class="ok"
          :disabled="saving || !(pair ? refs[0] && refs[1] : selected.length)"
          @click="confirm"
        >
          {{ saving ? '正在读取图片…' : library ? '保存场景' : '加入分镜' }}
        </button>
      </footer>
    </dialog>
  </div>
</template>
<script setup>
import { ref, computed, onBeforeUnmount } from 'vue';
import { materialImageUrl } from '@/utils/editorPro/materialLibrary';
import { DEFAULT_API_ORIGIN } from '@/utils/createCharacterTask';
import { listScenes, sceneFile } from '@/utils/sceneAssets';
const props = defineProps({ library: Boolean, disabled: Boolean, remaining: Number });
const emit = defineEmits(['local', 'insert']);
const names = {
  saved: '我的场景',
  mine: '我的插画',
  character: '我的角色',
  scene: '场景素材',
  background: '背景素材',
};
const modal = ref(null),
  fileInput = ref(null),
  pair = ref(false),
  refs = ref([]),
  selected = ref([]),
  slot = ref(0),
  source = ref('mine'),
  items = ref([]),
  loading = ref(false),
  message = ref(''),
  saving = ref(false),
  more = ref(false);
const tabs = computed(() =>
  props.library
    ? ['mine', 'scene', 'background']
    : !pair.value
    ? ['mine', 'saved']
    : slot.value === 0
    ? ['character', 'mine']
    : ['saved', 'scene', 'background', 'mine']
);
let version = 0,
  page = 1;
const blobs = [];
function close() {
  version++;
  modal.value?.close();
  blobs.splice(0).forEach((url) => URL.revokeObjectURL(url));
}
onBeforeUnmount(close);
function open(isPair) {
  pair.value = isPair;
  refs.value = [];
  selected.value = [];
  saving.value = false;
  modal.value.showModal();
  switchSlot(0);
}
function switchSlot(i) {
  slot.value = i;
  selectSource(tabs.value[0]);
}
function selectSource(t) {
  version++;
  source.value = t;
  page = 1;
  items.value = [];
  more.value = false;
  load();
}
async function load() {
  const v = version,
    t = source.value;
  loading.value = true;
  message.value = '';
  const path =
    t === 'mine'
      ? '/ill/?sort_param=createdAt&sort_num=desc&page=' + page
      : t === 'character'
      ? '/character?user_id=' + encodeURIComponent(localStorage.getItem('id') || '')
      : '/picture/?sort_param=heat&sort_num=desc&type=' + t + '&page=' + page;
  try {
    if (t === 'saved') {
      const data = await listScenes(page);
      if (v !== version) return;
      items.value.push(...data.items.map((item) => ({ ...item, saved: true, url: item.thumbnail })));
      more.value = data.more;
      page++;
      return;
    }
    const res = await fetch(
      (process.env.VUE_APP_API_BASE_URL || DEFAULT_API_ORIGIN).replace(/\/$/, '') + path,
      { headers: { Authorization: 'Bearer ' + localStorage.getItem('token') } }
    );
    const data = await res.json();
    if (v !== version) return;
    const list = [
      data.message,
      data.data,
      data.list,
      data.items,
      data.data?.list,
      data.data?.items,
    ].find(Array.isArray);
    if (!res.ok || !list) throw Error();
    const urls = new Set(items.value.map((i) => i.url));
    const fresh = list
      .map((item) => ({
        name: item.character_name || item.title || item.name || names[t],
        url: materialImageUrl(item),
      }))
      .filter((i) => i.url && !urls.has(i.url) && urls.add(i.url));
    items.value.push(...fresh);
    more.value = t !== 'character' && fresh.length > 0;
    page++;
  } catch {
    if (v === version) message.value = '读取失败，请检查登录状态后重新选择来源';
  } finally {
    if (v === version) loading.value = false;
  }
}
function matches(a, b) {
  return b.saved || a?.saved ? !!a?.saved && a._id === b._id : a?.url === b.url;
}
function order(item) {
  return pair.value
    ? matches(refs.value[slot.value], item)
      ? '✓'
      : ''
    : selected.value.findIndex((i) => matches(i, item)) + 1;
}
function choose(item) {
  if (saving.value) return;
  message.value = '';
  if (pair.value) {
    refs.value[slot.value] = item;
    if (!slot.value && !refs.value[1]) switchSlot(1);
    return;
  }
  const n = order(item);
  if (n) selected.value.splice(n - 1, 1);
  else if (selected.value.length < props.remaining) selected.value.push(item);
  else message.value = '本次最多还可添加 ' + props.remaining + ' 张';
}
function local(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const url = URL.createObjectURL(file);
  blobs.push(url);
  choose({ url, file, name: file.name });
}
async function read(item) {
  if (item.saved) return sceneFile(item);
  let f = item.file;
  if (!f) {
    const r = await fetch(item.url);
    if (!r.ok) throw Error('图片加载失败，请重新选择');
    const blob = await r.blob();
    f = new File([blob], item.name, { type: blob.type });
  }
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(f.type) || f.size > 11 * 1024 * 1024)
    throw Error('请选择 11 MB 以内的 PNG、JPEG 或 WebP');
  return f;
}
async function confirm() {
  const v = version;
  saving.value = true;
  try {
    const files = await Promise.all((pair.value ? refs.value : selected.value).map(read));
    if (v !== version) return;
    emit('insert', files, pair.value);
    close();
  } catch (e) {
    if (v === version) message.value = e.message;
  } finally {
    if (v === version) saving.value = false;
  }
}
</script>
<style scoped>
.sources,
.bar,
footer,
.slots {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}
button {
  cursor: pointer;
  background: white;
  border: 1px solid #d8cfe6;
  color: #463463;
  border-radius: 10px;
  padding: 10px 14px;
  font: inherit;
  font-size: 14px;
}
button:disabled {
  opacity: 0.5;
  cursor: default;
}
button:hover:enabled,
.chosen {
  background: #f3edff;
  border-color: #7439eb;
  color: #5721be;
}
dialog {
  width: min(780px, 90vw);
  max-height: 82vh;
  padding: 22px;
  border: 2px solid #281f16;
  border-radius: 20px;
  color: #312838;
  box-sizing: border-box;
}
dialog::backdrop {
  background: #25153670;
}
.bar,
footer {
  justify-content: space-between;
}
h2 {
  margin: 0;
  font-size: 20px;
}
.tabs {
  justify-content: flex-start;
  margin: 18px 0;
}
.slots {
  margin-top: 16px;
}
.slots button {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 130px;
  text-align: left;
  overflow-wrap: anywhere;
}
.slots img {
  width: 64px;
  height: 60px;
  object-fit: contain;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(118px, 1fr));
  gap: 12px;
  max-height: 40vh;
  overflow: auto;
  margin-bottom: 12px;
}
.grid button {
  padding: 5px;
  position: relative;
  overflow: hidden;
}
.grid img {
  display: block;
  width: 100%;
  height: 110px;
  object-fit: contain;
}
.grid span {
  display: block;
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
}
.grid b {
  position: absolute;
  top: 5px;
  right: 5px;
  background: #7337ed;
  color: white;
  padding: 4px 8px;
  border-radius: 15px;
}
footer {
  margin-top: 16px;
  color: #665971;
  font-size: 13px;
}
.ok {
  background: #7239ed;
  color: white;
}
</style>
