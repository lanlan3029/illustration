<template>
  <main class="film">
    <header>
      <div>
        <small>KIDSTORY / MOTION</small>
        <h1>分镜动画</h1>
      </div>
      <StoryboardSources
        :disabled="busy || drawing || frames.length >= 24"
        :remaining="24 - frames.length"
        @local="picker.click()"
        @insert="insert"
      />
      <input
        ref="picker"
        hidden
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp"
        @change="pick"
      />
    </header>
    <p v-if="error" role="alert">{{ error }}</p>
    <section>
      <div class="stage">
        <div class="screen" @dragover.prevent @drop.prevent="add($event.dataTransfer.files)">
          <video v-if="playing" :src="playing.url" controls playsinline :key="playing._id"></video>
          <div class="pair" v-else-if="current?.scene">
            <figure v-for="(url, i) in [current.src, current.sceneSrc]" :key="url">
              <img :src="url" alt="" />
              <figcaption>{{ i ? '场景参考' : '角色参考' }}</figcaption>
            </figure>
          </div>
          <img v-else-if="current" :src="current.src" :alt="current.name" />
          <button v-else class="empty" @click="picker.click()">
            <b>＋</b>拖入分镜，或点此选择图片<small
              >PNG / JPG / WebP · 最多 24 张 · 每张 11 MB 以内</small
            >
          </button>
        </div>
        <div class="row">
          <span>{{ playing ? playing.name : current?.name || '首帧预览' }}</span>
          <button v-if="playing" @click="playing = null">返回分镜</button>
          <button v-else-if="current" :disabled="busy || drawing" @click="remove">移除</button>
        </div>
        <div class="strip">
          <button
            v-for="(f, i) in frames"
            :key="f.id"
            :class="{ on: i === index }"
            @click="
              index = i;
              playing = null;
            "
          >
            <img :src="f.src" alt="" /><span>{{ i + 1 }} {{ f.sent ? '✓' : '' }}</span>
          </button>
        </div>
      </div>
      <aside>
        <small>SEEDANCE 2.5 FLASH · 720P</small>
        <h2>分镜提示词</h2>
        <input
          class="idea"
          v-if="current"
          v-model="current.idea"
          maxlength="250"
          placeholder="动作意图（选填），例如小熊向窗外招手"
          :disabled="locked"
        />
        <div class="row tools">
          <button :disabled="locked || !enabled" @click="describe([current])">
            {{ drawing ? '正在识图…' : '生成分镜提示词' }}
          </button>
          <button
            v-if="waiting.length > 1"
            :disabled="drawing || busy || !enabled"
            @click="describe(waiting.filter((f) => !f.prompt.trim()))"
          >
            补齐空白提示词
          </button>
        </div>
        <small>识图会将所选图片发送给 APIMart。可修改提示词后再生成视频。</small>
        <textarea
          :value="current?.prompt || ''"
          :disabled="locked"
          maxlength="1500"
          placeholder="描述谁在做什么，以及动作的先后顺序"
          @input="current.prompt = $event.target.value"
        ></textarea>
        <div class="row presets">
          <button v-for="(v, k) in prompts" :key="k" :disabled="locked" @click="current.prompt = v">
            {{ k }}
          </button>
        </div>
        <h2>片段时长</h2>
        <div class="row times">
          <button
            v-for="n in [4, 6, 8, 10]"
            :key="n"
            :class="{ on: current?.seconds === n }"
            :disabled="locked"
            @click="current.seconds = n"
          >
            {{ n }} 秒
          </button>
        </div>
        <p>
          固定机位 · {{ current?.scene ? '双图参考 · 4:3' : '沿用首帧比例' }} · 无声<br />图片会上传至
          APIMart，保留 3 天。
        </p>
        <p v-if="ready && !enabled">视频生成尚未开放，仍可编辑动作。</p>
        <button class="primary" :disabled="!enabled || locked" @click="send([current])">
          {{ busy ? '正在提交…' : '生成当前分镜' }} · {{ price(current?.seconds || 6) }}
        </button>
        <button
          v-if="waiting.length > 1"
          class="batch"
          :disabled="!enabled || busy || drawing"
          @click="send(waiting)"
        >
          生成待提交的 {{ waiting.length }} 页 · {{ price(waiting.reduce((s, f) => s + f.seconds, 0)) }}
        </button>
        <button v-if="busy" class="batch" @click="stop = true">当前提交后停止</button>
        <button v-if="current?.sent && !busy" class="batch" @click="reset">重新编辑为新任务</button>
      </aside>
    </section>
    <div class="row">
      <h2>生成记录</h2>
      <button @click="load">刷新</button>
    </div>
    <p v-if="!jobs.length">提交后可在这里查看进度。视频链接有时效，请及时下载。</p>
    <article v-for="j in jobs" :key="j._id">
      <div>
        <strong>{{ j.name }}</strong
        ><small
          >{{ new Date(j.createdAt).toLocaleString() }} · {{ j.seconds }} 秒 · {{ j.cost }} 积分</small
        >
      </div>
      <span>{{ j.message || labels[j.status] }}</span>
      <template v-if="j.url"
        ><button @click="preview(j)">播放</button
        ><a :href="j.url" target="_blank" rel="noopener noreferrer" download>打开 / 下载</a></template
      >
    </article>
  </main>
</template>
<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import StoryboardSources from '@/components/StoryboardSources.vue';
import { takeVideoFrame } from '@/utils/videoFrame';
import { DEFAULT_API_ORIGIN } from '@/utils/createCharacterTask';
const picker = ref(null),
  frames = ref([]),
  index = ref(0),
  playing = ref(null),
  jobs = ref([]);
const ready = ref(false),
  enabled = ref(false),
  busy = ref(false),
  stop = ref(false),
  error = ref(''),
  rate = ref(0);
const current = computed(() => frames.value[index.value]);
const waiting = computed(() => frames.value.filter((f) => !f.sent));
const drawing = ref(false);
const locked = computed(() => drawing.value || busy.value || !current.value || current.value.sent);
const labels = {
  starting: '提交中',
  pending: '排队中',
  processing: '生成中',
  completed: '已完成',
  failed: '失败',
  review: '待核对',
};
const prompts = {
  自然表情: '角色轻轻呼吸，自然眨眼，视线转向身旁的伙伴，最后微笑点头。',
  数数: '农夫看着张开的手，另一只手的食指从拇指到小指依次轻点五次，眼睛跟随指尖，最后微笑点头。',
  喝茶: '农夫慢慢举起茶杯，低头轻抿，杯中热气升起，放下杯子后微笑。',
  飘雪: '雪花缓缓飘落，熟睡的小动物随着呼吸轻轻起伏，耳尖微动，积雪逐渐覆盖身体。',
};
const price = (s) =>
  !ready.value
    ? '核价中'
    : rate.value
    ? s * rate.value + ' 积分'
    : enabled.value
    ? '管理员试用 · API 计费'
    : '未开放';
const uid = () => crypto.randomUUID();
function insert(files, pair = false) {
  if (
    busy.value ||
    drawing.value ||
    !files.length ||
    frames.value.length + (pair ? 1 : files.length) > 24
  )
    return;
  error.value = '';
  playing.value = null;
  index.value = frames.value.length;
  for (const file of pair ? [files[0]] : files) {
    const scene = pair ? files[1] : null;
    frames.value.push({
      id: uid(),
      file,
      scene,
      sceneSrc: scene ? URL.createObjectURL(scene) : '',
      src: URL.createObjectURL(file),
      name: scene ? file.name + ' + ' + scene.name : file.name,
      prompt: '',
      idea: '',
      seconds: 6,
    });
  }
}
function release(f) {
  URL.revokeObjectURL(f.src);
  if (f.sceneSrc) URL.revokeObjectURL(f.sceneSrc);
}
function encodeFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(Error('读取失败'));
    reader.readAsDataURL(file);
  });
}
async function references(f) {
  return { image: await encodeFile(f.file), scene: f.scene ? await encodeFile(f.scene) : undefined };
}
async function describe(list) {
  if (drawing.value || busy.value) return;
  if (!list.length) {
    error.value = '所有分镜已有提示词';
    return;
  }
  if (list.some((f) => f.prompt.trim()) && !window.confirm('用新提示词替换当前内容？')) return;
  drawing.value = true;
  error.value = '';
  try {
    for (const f of list) {
      if (disposed) break;
      const result = await api({ ...(await references(f)), idea: f.idea, seconds: f.seconds }, 'prompt');
      f.prompt = result.prompt;
    }
  } catch (e) {
    error.value = e.message;
  } finally {
    drawing.value = false;
  }
}
function add(list) {
  if (busy.value) return;
  const files = Array.from(list).sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true })
  );
  if (
    files.length + frames.value.length > 24 ||
    files.some(
      (f) => !['image/png', 'image/jpeg', 'image/webp'].includes(f.type) || f.size > 11 * 1024 * 1024
    )
  ) {
    error.value = '最多 24 张，每张需为 11 MB 以内的 PNG、JPG 或 WebP';
    return;
  }
  insert(files);
}
function pick(e) {
  add(e.target.files);
  e.target.value = '';
}
function remove() {
  release(current.value);
  frames.value.splice(index.value, 1);
  index.value = Math.max(0, index.value - 1);
}
function reset() {
  Object.assign(current.value, { id: uid(), sent: false });
  playing.value = null;
}
function preview(j) {
  playing.value = j;
  document.querySelector('.film .screen').scrollIntoView({ block: 'center' });
}
async function api(body, endpoint = 'jobs') {
  const token = localStorage.getItem('token');
  if (!token) throw Error('请先登录');
  const r = await fetch(
    (process.env.VUE_APP_API_BASE_URL || DEFAULT_API_ORIGIN).replace(/\/$/, '') +
      '/story-video/' +
      endpoint,
    {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    }
  );
  const data = await r.json();
  if (!r.ok || data.error || (!data.job && !data.jobs && !data.prompt))
    throw Error(data.error || '无法获取任务，请检查登录状态和视频服务');
  return data;
}
let timer,
  disposed = false,
  loading = false;
async function load() {
  if (disposed) return;
  if (loading) {
    timer = setTimeout(load, 1500);
    return;
  }
  loading = true;
  try {
    const data = await api();
    enabled.value = data.enabled;
    rate.value = data.rate;
    ready.value = true;
    jobs.value = data.jobs;
  } catch (e) {
    error.value = e.message;
  } finally {
    loading = false;
    clearTimeout(timer);
    if (
      !disposed &&
      (busy.value || jobs.value.some((j) => ['starting', 'pending', 'processing'].includes(j.status)))
    )
      timer = setTimeout(load, 9000);
  }
}
async function send(items) {
  if (busy.value || !enabled.value || items.some((f) => !f || f.sent)) return;
  if (items.some((f) => !f.prompt.trim())) {
    error.value = '请为每一页填写动作';
    return;
  }
  const total = items.reduce((s, f) => s + f.seconds, 0),
    unit = rate.value;
  if (
    !window.confirm(
      '将上传 ' + items.length + ' 张图片并生成 ' + total + ' 秒视频，' + price(total) + '。确认提交？'
    )
  )
    return;
  busy.value = true;
  stop.value = false;
  error.value = '';
  try {
    for (const f of items) {
      if (stop.value || disposed) break;
      const images = await references(f);
      if (stop.value || disposed) break;
      const { job } = await api({
        id: f.id,
        name: f.name,
        ...images,
        prompt: f.prompt,
        seconds: f.seconds,
        cost: unit * f.seconds,
      });
      f.sent = true;
      if (['failed', 'review'].includes(job.status)) {
        error.value = job.message;
        break;
      }
    }
  } catch (e) {
    error.value = e.message + '。请刷新记录核对提交情况。';
  } finally {
    busy.value = false;
    await load();
  }
}
onMounted(async () => {
  load();
  const url = takeVideoFrame();
  if(url instanceof File){add([url]);return;}
  if (url)
    try {
      const res = await fetch(url);
      if (!res.ok) throw Error();
      const blob = await res.blob();
      add([new File([blob], 'AI 插画', { type: blob.type })]);
    } catch {
      error.value = '无法读取首帧，请下载插画后手动导入';
    }
});
onBeforeUnmount(() => {
  disposed = true;
  clearTimeout(timer);
  frames.value.forEach(release);
});
</script>
<style scoped>
.pair {
  display: flex;
  width: 100%;
  gap: 8px;
  justify-content: center;
}
.pair figure {
  width: 46%;
  margin: 0;
  text-align: center;
}
.pair figure img {
  height: auto;
  aspect-ratio: 1;
  object-fit: contain;
}
.idea {
  width: 100%;
  padding: 10px;
  border: 1px solid #cbd8d3;
  box-sizing: border-box;
  border-radius: 10px;
}
.tools {
  margin: 10px 0;
  justify-content: flex-start;
}
.tools button {
  color: #6136bb;
  background: #f3ecff;
}
aside small {
  margin-bottom: 10px;
}

.film {
  max-width: 1180px;
  margin: auto;
  padding: clamp(16px, 3vw, 44px);
  color: #263e39;
  overflow: auto;
  height: 100%;
  box-sizing: border-box;
}
header,
.row,
article {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
h1 {
  font-size: 29px;
  margin: 4px 0 16px;
}
h2 {
  font-size: 17px;
  margin: 18px 0 10px;
}
small,
p {
  display: block;
  color: #61726f;
  font-size: 13px;
  line-height: 1.7;
}
section {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(290px, 1fr);
  align-items: start;
  gap: 24px;
  margin: 8px 0 22px;
}
.stage {
  min-width: 0;
}
.screen {
  background: #edf1eb;
  border-radius: 18px;
  overflow: hidden;
  aspect-ratio: 4/3;
  display: grid;
  place-items: center;
  margin-bottom: 10px;
}
.screen img,
video {
  width: 100%;
  height: 100%;
  object-fit: contain;
  min-height: 0;
}
video {
  background: #192825;
}
button,
a {
  cursor: pointer;
  font: inherit;
  font-size: 14px;
  padding: 9px 13px;
  border-radius: 10px;
  border: 1px solid #d5dfdb;
  background: white;
  color: #235a4c;
}
button:disabled {
  opacity: 0.52;
  cursor: default;
}
.empty {
  background: transparent;
  border: 0;
}
.empty b {
  display: block;
  font-size: 34px;
  margin-bottom: 8px;
}
.empty small {
  margin-top: 10px;
}
aside {
  background: #fff;
  border: 1px solid #e3e9e6;
  border-radius: 18px;
  padding: 20px;
}
textarea {
  width: 100%;
  resize: vertical;
  min-height: 110px;
  font: inherit;
  font-size: 15px;
  line-height: 1.7;
  box-sizing: border-box;
  padding: 12px;
  border: 1px solid #cbd8d3;
  border-radius: 10px;
}
.presets {
  justify-content: flex-start;
  gap: 6px;
  margin-top: 8px;
}
.presets button {
  font-size: 13px;
  padding: 6px 9px;
}
.times button {
  flex: 1;
  padding: 8px 4px;
}
.on,
button:hover:enabled {
  border-color: #7137e5;
  background: #f4efff;
}
button.primary,
button.primary:hover:enabled {
  background: #7137e5;
  color: white;
  border: none;
  padding: 14px;
}
.batch,
.primary {
  width: 100%;
  margin-top: 8px;
}
.strip {
  display: flex;
  gap: 8px;
  overflow: auto;
  padding: 10px 0;
}
.strip button {
  flex: none;
  padding: 4px;
}
.strip img {
  display: block;
  width: 78px;
  height: 59px;
  object-fit: contain;
}
.strip .on {
  outline: 2px solid #7137e5;
  outline-offset: -2px;
}
article {
  padding: 14px 0;
  border-top: 1px solid #dae4dd;
  font-size: 14px;
}
article div {
  margin-right: auto;
}
strong,
.row span {
  overflow-wrap: anywhere;
}
[role='alert'] {
  color: #ab4527;
}
@media (max-width: 980px) {
  section {
    grid-template-columns: 1fr;
  }
}
</style>
