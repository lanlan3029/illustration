<template>
<div class="container">
  <div class="box">
<h1>上传成功，非常感谢您的分享。</h1>
<el-image
      :src="sumitImg"
      fit="contain"></el-image>

<div class="middle">
  <el-button type="primary" @click="upload">继续上传</el-button>
  <el-button @click="home">返回首页</el-button>
</div>
  </div>
</div>
</template>

<script>
export default {
  data(){
    return{
      sumitImg:require('../assets/images/submit.webp')
    }
  },
  methods:{
   upload(){
    this.$router.push('/user/upload');
   },
   home(){
    this.$router.push('/')
   }
  }
    
}
</script>

<style scoped src="../styles/submissionResult.css"></style>
