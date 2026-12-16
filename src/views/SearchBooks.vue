<template>
    <div>
      <div class="content catalog-page">
        <div class="content-left">
          <header class="catalog-toolbar">
            <h1>{{ $i18n.locale === 'en' ? 'Search results' : '搜索结果' }}</h1>
            <el-select
              v-model="model"
              placeholder="排序方式"
              size="default"
            >
              <el-option
                v-for="item in sortList"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
           
            <el-radio-group v-model="button2"  size="default">
              <el-radio-button label="不限"></el-radio-button>
              <el-radio-button label="百科"></el-radio-button>
              <el-radio-button label="习惯"></el-radio-button>
              <el-radio-button label="益智"></el-radio-button>
              <el-radio-button label="艺术"></el-radio-button>
              <el-radio-button label="英语"></el-radio-button>
            </el-radio-group>
          </header>
          <CatalogState v-if="loading" :message="$t('books.loading')" />
          <CatalogState v-else-if="failed" :message="$t('books.errorOccurred')" retry @retry="searchFun" />
          <CatalogState v-else-if="!results.length" :message="$i18n.locale === 'en' ? 'No books found' : '暂无相关绘本，试试其他关键词吧'" />
          <div v-else class="box">
        <div class="items">
          <div class="item" v-for="item in results" :key="item._id">
            <el-card>
              <div>
                <el-image lazy loading="lazy" decoding="async" :src="$illustrationPreview({ content: item.content?.[0], cover_thumbnail: item.cover_thumbnail })" @error="$thumbnailFailed(item)" class="image" fit="cover" @click="toDetail(item._id)" />
                 <div class="data">
                <span class="name">{{item.title}}</span>
                <div class="icon">
                  <span v-if="likeBookArr.includes(item._id)"><i   style="color:#F489B5" class="iconfont icon-aixin1"></i></span>
                  <span v-else class="iconfont icon-aixin"><i @click="likeBookFun(item._id)" ></i></span></div>
              </div>
              </div>
            </el-card>
          </div>
          </div>
         
        </div>
        </div>
  
      </div>
    </div>
  </template>
  
  <script>
import CatalogState from '@/components/CatalogState.vue'
  // @ is an alias to /src
  
  import { mapState } from 'vuex'
  import { getCollectionBook, getLikeBook } from '@/api/userCollect'

  export default {
    name: "SearchBooks",
    components: { CatalogState },
    computed:mapState([
           "collectBookArr",
          "likeBookArr","searchInput"
      ]),
    data() {
      return {
        userid:localStorage.getItem("id"),
        results: [],
        requestId: 0,
        loading: true,
        failed: false,
        sortList: [
          {
            value: "default",
            label: "默认",
          },
          {
            value: "hot",
            label: "热度",
          },
          {
            value: "time",
            label: "时间",
          },
        ],
        model: "",
        button1: "不限",
        button2: "不限",
      };
    },
    methods: {
      //去绘本详情页
      toDetail(id) {
        this.$router.push({name:'bookdetails',params:{bookId:id}});
      },
     
      async searchFun() {
        const requestId = ++this.requestId
        this.loading = true
        this.failed = false
        try {
          const keyword = this.$route.query.keyWord || this.searchInput
          const { data } = await this.$http.get('/book/', {
            params: { sort_param: 'heat', sort_num: 'desc', keyword, page: 1 }
          })
          if (!Array.isArray(data.message)) throw new Error('Invalid book list')
          for (const book of data.message) {
            if (requestId !== this.requestId) return
            const cover = book.content?.[0]
            if (!/^[a-f\d]{24}$/i.test(cover || '')) continue
            try {
              const image = await this.$http.get('/ill/' + cover)
              book.content[0] = image.data.message.content
            } catch {
              // 单张封面加载失败时仍显示其他搜索结果。
              book.content[0] = ''
            }
          }
          if (requestId === this.requestId) this.results = data.message
        } catch {
          if (requestId === this.requestId) this.failed = true
        } finally {
          if (requestId === this.requestId) this.loading = false
        }
      },

      //点击喜欢绘本
      likeBookFun(id) {
        this.$http
          .post(`/user/like/`+id,{ownerid:this.userid,type:"book",likeid:id}
          ,{
            headers:{
              "Authorization":"Bearer "+localStorage.getItem("token")
            }
          })
          .then((response) => {
            console.log(response)
            if (response.data.desc === "success") {
                //把该插画ID添加到用户已收藏插画数组
                this.$store.commit("likeBook",id)
            } 
          })
          .catch((error) => console.log(error));
      },
  
    },
    watch: {
      '$route.query.keyWord'() {
        this.searchFun()
      }
    },
    async mounted() {
      if (this.userid && localStorage.getItem('token')) {
        await Promise.all([
          getCollectionBook(this.$http, this.$store),
          getLikeBook(this.$http, this.$store)
        ])
      }
      await this.searchFun()
    },
  
  };
  </script>
  <style scoped>
  .content {
    display: flex;
    justify-content: center;
  }
  .content-left {
  height: calc(100dvh - var(--ks-header-height) - 40px);
  overflow-y: auto;
  min-width: 0;
}
.items{
  width:100%;
  height:auto;
  padding: 0 12px;
  margin-top:2vh;
  display: flex;
  flex-wrap: wrap;
  align-content:flex-start;  
  gap: 24px; /* 列间距 */
}.item {
  box-sizing: border-box;
  flex: 0 0 calc((100% - 72px) / 4); /* 五列：四处gap共96px */
  margin: 0; /* 通过 gap 控制间距 */
  border-radius: 8px;
  user-select: none;
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.item:hover {
  transform: scale(1.02);
}
.card{ 
  width: 100%; 
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  transform: translateY(0);
}

.card:hover {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
  transform: translateY(-4px);
}
.image {
  width: 100%;
  aspect-ratio: 3 / 2; /* 稳定比例，避免高度不一致 */
  object-fit: cover;
  border-radius: 4px;
  cursor: pointer;
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.item:hover .image {
  transform: scale(1.05);
}
.img-placeholder, .img-error{
  width: 100%;
  height: 100%;
  display:flex;
  align-items:center;
  justify-content:center;
  background:#f5f6fa;
  color:#c0c4cc;
}
.text {
  margin:1vh 0;
}
.data{
  display: flex;
  height:18px;
justify-content: space-between;
color:#606266;
align-items: center;
overflow: hidden;
margin-top:8px;
  
}
.data .name{
  min-width: 0;
  flex: 1;
  white-space:nowrap;
overflow:hidden;
text-overflow:ellipsis;
font-size:14px;
font-weight: 500;
text-align: left;
}
.data .icon{
  width: 24px;
  display: inline-flex;
  justify-content: flex-end;
  align-items: center;
  font-size:14px;
  cursor:pointer;
}

.data .icon .collect-icon {
  cursor: pointer;
  padding: 4px;
  display: inline-block;
  font-size: 20px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  line-height: 1;
}

.data .icon .collect-icon:hover {
  transform: scale(1.15);
}

.data .icon .collect-icon.collect-animate {
  animation: collectPulse 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  pointer-events: none;
}

@keyframes collectPulse {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.6) rotate(15deg);
  }
  100% {
    transform: scale(1) rotate(0deg);
  }
}
.box{
  margin-bottom: 32px;
}
.loading{
  position: absolute;
  top:50%;
  left:40%;
  color:#C0C4CC;
  font-size:18px;
}
.loading .text{
  display: block;
}

@media (max-width: 640px) {
  .catalog-toolbar .el-radio-group {
    display: grid;
    width: 100%;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }
  .catalog-toolbar :deep(.el-radio-button__inner) {
    width: 100%;
    border: 1px solid var(--ks-border);
    border-radius: var(--ks-radius-sm);
  }
}

/* 自定义类别选择按钮的选中颜色 */
:deep(.el-radio-button.is-active .el-radio-button__inner) {
  background-color: var(--ks-primary) !important;
  border-color: var(--ks-primary) !important;
  color: #fff !important;
  box-shadow: -1px 0 0 0 var(--ks-primary) !important;
}

:deep(.el-radio-button__inner:hover) {
  color: var(--ks-primary);
}

:deep(.el-radio-button:first-child .el-radio-button__inner) {
  border-left: 1px solid #dcdfe6;
}
  </style>