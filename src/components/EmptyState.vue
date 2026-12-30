<script setup>
import { Picture } from '@element-plus/icons-vue'
defineProps({title:{type:String,default:'暂无内容'},description:String})
</script>
<template><div class="empty-state"><div class="empty-icon"><el-icon><Picture /></el-icon></div><h3>{{title}}</h3><p v-if="description">{{description}}</p><slot /></div></template>