<template>
    <div class="container">
      <div class="box">
        <div class="steps">
        <el-steps :space="200" :active="1" finish-status="success" align-center>
      <el-step title="修改成功"></el-step>
      <el-step title="待审核"></el-step>
      <el-step title="发布成功"></el-step>
    </el-steps></div>
    
    <div class="middle">
      <el-button type="primary" @click="home">返回首页</el-button>
    </div>
      </div>
    </div>
    </template>
    
    <script>
    export default {
      data(){
        return{}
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
