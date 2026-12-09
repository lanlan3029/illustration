<template>
  <div class="about-page">
    <div class="about-inner">
      <button type="button" class="about-back" @click="goBack">
        ‹ {{ $t('aboutUs.back') }}
      </button>

      <div class="about-layout">
      <div class="about-card">
        <header class="about-head">
          <h1>{{ $t('aboutUs.title') }}</h1>
          <p class="about-lead">{{ $t('aboutUs.lead') }}</p>
        </header>

        <section class="about-section" aria-labelledby="about-credits-heading">
          <h2 id="about-credits-heading" class="about-section-title">
            {{ $t('aboutUs.creditsHeading') }}
          </h2>
          <ul class="credit-list">
            <li v-for="item in credits" :key="item.id" class="credit-item">
              <div class="credit-row">
                <a
                  :href="item.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="credit-link"
                >{{ item.name }}</a>
                <span v-if="item.license" class="credit-license">{{ item.license }}</span>
              </div>
              <p class="credit-desc">{{ creditDescription(item) }}</p>
            </li>
          </ul>
        </section>

        <p class="about-footnote">{{ $t('aboutUs.footnote') }}</p>
      </div>
      <aside class="community" aria-labelledby="community-title">
        <svg class="community-doodle" viewBox="0 0 90 70" fill="none" aria-hidden="true">
          <path d="M19 52c9-18 26-22 43-20M49 32c-4-8-3-14 3-19 6 6 7 12 2 19M38 39c-8 0-13-3-15-9 8-3 14-1 18 6M60 32c2-7 7-11 14-10 0 7-4 12-12 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M16 18v8m-4-4h8M76 48v6m-3-3h6" stroke="#d8ae57" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <h2 id="community-title">{{ isEnglish ? 'Find us' : '找到我们' }}</h2>
        <p class="community-intro">{{ isEnglish ? 'Stay connected with KidStory for updates and creative inspiration.' : '关注 KidStory，发现更多创作灵感与最新动态。' }}</p>
        <div class="community-grid">
          <div v-for="channel in channels" :key="channel.zh" class="community-channel">
            <img v-if="channel.qr" class="community-qr" :src="channel.qr" :alt="isEnglish ? channel.en + ' QR code' : channel.zh + '二维码'">
            <div v-else class="qr-placeholder">
              <span class="qr-corners" aria-hidden="true"></span>
              <span>{{ isEnglish ? 'Coming soon' : '待添加' }}</span>
            </div>
            <h3>{{ isEnglish ? channel.en : channel.zh }}</h3>
            <p class="channel-desc">{{ isEnglish ? channel.descEn : channel.descZh }}</p>
          </div>
        </div>
      </aside>
      </div>
    </div>
  </div>
</template>

<script>
import { OPEN_SOURCE_CREDITS } from '@/data/openSourceCredits'

export default {
  name: 'AboutUsPage',
  computed: {
    isEnglish() {
      return this.$i18n?.locale === 'en'
    },
    channels() {
      return [
        { zh: '公众号', en: 'WeChat', descZh: '故事、插画和育儿经验分享', descEn: 'Stories, illustrations and parenting experiences', qr: '/images/community/wechat-public-account.jpg' },
        { zh: '小红书', en: 'Xiaohongshu', descZh: '故事、插画和育儿经验分享', descEn: 'Stories, illustrations and parenting experiences', qr: '/images/community/xiaohongshu.jpg' },
        { zh: '小程序', en: 'Mini Program', descZh: '图文日记成册', descEn: 'Turn illustrated diaries into books', qr: '/images/community/wechat-mini-program.jpg' },
      ]
    },
    credits() {
      return OPEN_SOURCE_CREDITS
    },
  },
  methods: {
    creditDescription(item) {
      const loc = this.$i18n?.locale === 'en' ? 'en' : 'zh'
      return loc === 'en' ? (item.descriptionEn || item.descriptionZh) : item.descriptionZh
    },
    goBack() {
      if (window.history.length > 1) {
        this.$router.back()
      } else {
        this.$router.push('/user/profile')
      }
    },
  },
}
</script>

<style scoped>
.about-page { min-height: calc(100vh - 120px); box-sizing: border-box; padding: 35px 28px 72px; background: #e6d8c5; color: #3d3d56; }
.about-inner { max-width: 1280px; margin: 0 auto; text-align: left; }
.about-back { display: inline-flex; align-items: center; min-height: 38px; margin: 0 0 22px; padding: 0 17px; border: 0; border-radius: 999px; background: #f5ecdf; color: #655b70; font-size: 14px; cursor: pointer; }
.about-back:hover { background: #fff9f1; }
.about-back:focus-visible, .credit-link:focus-visible { outline: 2px solid #8167a9; outline-offset: 4px; }
.about-layout { display: grid; grid-template-columns: minmax(0, .82fr) minmax(0, 1.18fr); overflow: hidden; min-height: 660px; border-radius: 28px; background: #ede8f5; box-shadow: 0 14px 40px rgba(97, 75, 81, .08); }
.about-card { position: relative; z-index: 1; min-width: 0; padding: 68px 55px 65px; background: #f8f1e7; }
.about-card::after { content: ''; position: absolute; z-index: -1; top: 0; bottom: 0; right: -19px; width: 20px; background: radial-gradient(circle at 0 20px, #f8f1e7 20px, transparent 20.5px) 0 0 / 20px 40px repeat-y; }
.about-head h1, .community h2 { margin: 0 0 22px; color: #3d3d56; font-size: clamp(30px, 3vw, 40px); line-height: 1.25; letter-spacing: .01em; }

.about-lead { max-width: 350px; margin: 0; color: #6b6b84; font-size: 14px; line-height: 1.9; }
.about-section { margin-top: 52px; }
.about-section-title { margin: 0 0 12px; color: #51465e; font-size: 16px; font-weight: 700; }
.credit-list { list-style: none; margin: 0; padding: 0; }
.credit-item { padding: 14px 0; border-bottom: 1px solid #e7dcd2; }
.credit-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.credit-link { color: #5d5270; font-size: 13px; font-weight: 700; text-decoration: none; overflow-wrap: anywhere; }
.credit-link::after { content: ' ↗'; color: #a38ab3; }
.credit-link:hover { color: #8167a9; text-decoration: underline; }
.credit-license { padding: 2px 6px; border-radius: 4px; background: #ede5eb; color: #796b82; font-size: 10px; }
.credit-desc { margin: 6px 0 0; color: #837982; font-size: 12px; line-height: 1.7; }
.about-footnote { margin: 20px 0 0; color: #9a9093; font-size: 11px; line-height: 1.7; }
.community { position: relative; min-width: 0; padding: 68px 54px 70px 72px; }
.community-doodle { position: absolute; top: 45px; right: 45px; width: 76px; height: 60px; color: #aa98b9; }
.community-intro { max-width: 490px; margin: 0; color: #6b6680; font-size: 14px; line-height: 1.9; }
.community-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px; margin-top: 74px; }
.community-channel { min-width: 0; text-align: center; }
.community-qr { display: block; box-sizing: border-box; width: 100%; aspect-ratio: 1; padding: 8px; object-fit: contain; border-radius: 16px; background: #fff; }
.qr-placeholder { display: flex; align-items: center; justify-content: center; width: 100%; aspect-ratio: 1; border-radius: 16px; background: #fff; color: #8c7997; font-size: 12px; }
.qr-corners { display: none; }
.community-channel h3 { display: inline-block; margin: 22px 0 0; padding: 6px 18px; border-radius: 999px; background: #dcd1e9; color: #51465e; font-size: 14px; line-height: 1.4; font-weight: 700; }
.channel-desc { max-width: 165px; margin: 12px auto 0; color: #6b6680; font-size: 13px; line-height: 1.7; }
@media (max-width: 900px) { .about-card { padding: 55px 38px; } .community { padding: 55px 38px 60px 50px; } .community-grid { gap: 14px; } }
@media (max-width: 700px) { .about-page { padding: 22px 16px 48px; } .about-back { margin-bottom: 16px; } .about-layout { display: block; border-radius: 22px; } .about-card { padding: 38px 28px 42px; } .about-card::after { top: auto; bottom: -15px; right: 0; left: 0; width: auto; height: 16px; background: radial-gradient(circle at 16px 0, #f8f1e7 16px, transparent 16.5px) 0 0 / 32px 16px repeat-x; } .about-section { margin-top: 34px; } .community { padding: 52px 28px 44px; } .community-doodle { top: 31px; right: 27px; width: 62px; } .community-grid { margin-top: 35px; gap: 14px; } }
@media (max-width: 450px) { .community-grid { grid-template-columns: 1fr; gap: 24px; } .community-channel { display: grid; grid-template-columns: 112px 1fr; grid-template-rows: auto auto; column-gap: 20px; align-items: center; text-align: left; } .community-qr, .qr-placeholder { grid-row: 1 / 3; } .community-channel h3 { justify-self: start; align-self: end; margin: 0; } .channel-desc { align-self: start; margin: 10px 0 0; } }
</style>
